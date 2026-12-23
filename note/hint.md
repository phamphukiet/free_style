# Code Hinting and Error Detection Feature Design

## 1. Feature Overview

The editor automatically detects errors and suggests fixes like VS Code. Analysis runs locally on the machine without calling an agent while typing.

| Group | Feature | Display |
| --- | --- | --- |
| Error detection | Syntax errors, misspelled keywords, undeclared names, unused variables | Underlines and red highlights, quick-fix lightbulb |
| Variable suggestions | Return variables, variables needing declaration | Ghost text, Tab to accept |
| After editing a function | Update `return`, call sites, `async` | Quick-fix lightbulb |
| Ask AI | When no rule can fix it | Triggered only when the user clicks |

Example (Python):

```python
dev plus(a, b):
    c = a + b
    return d

```

| Location | Message | Suggested Fix |
| --- | --- | --- |
| `dev` | Invalid keyword | Change to `def` |
| `d` | `d` is not declared | Change to `c` |
| `c` | `c` is assigned but unused | Return `c` (same fix as `d`) |

VS Code usually only dims unused variables. Here, `c` is highlighted in red.

v1 Limitations:

* Multi-language
* Single-file analysis only, up to 5,000 lines
* Stay silent when unsure. For example, if a file has `from x import *`, skip the undeclared-name rule
* No auto-editing code; the user chooses

## 2. Flow

The backend uses `web-tree-sitter` to parse multiple languages, including incomplete code. Library and grammar versions must be pinned to compatible releases.

### Error Detection

```
Pause typing 500 ms
  → Renderer sends { path, text, languageId, version }
  ▼  IPC hint:analyze
Backend: parse → build scope table → run rules → generate quick fixes
  ▼  { version, diagnostics[], fixes[] }
Renderer: stale version → discard
          current → setModelMarkers → user clicks lightbulb → apply

```

If there is a syntax error inside a function, only report the syntax error for that function. Misspelled keywords (`dev`) are detected first, re-parsed with `def`, and then the remaining rules run.

### Variable Suggestions

```
Cursor after "return " or on an undeclared name
  ▼  IPC hint:suggest { text, position, languageId }
Backend: collect in-scope variables → rank (unused, most recently declared)
  ▼  { items[] } → show ghost text → Tab to accept

```

### After Editing a Function

```
Cursor enters function → backend saves snapshot (params, variables, return, async)
Pause typing → compare against snapshot → diff found → generate suggestions in same file
Cursor leaves function with no errors → update snapshot

```

## 3. Use Cases

| ID | UC Name | Input | Output |
| --- | --- | --- | --- |
| UC-01 | Analyze file | Content, language, version | Syntax tree, scope table |
| UC-02 | Report syntax and keyword errors | Syntax tree, keyword list | Error with location, suggested valid keyword |
| UC-03 | Report undeclared names | Scope table, built-in list | Error, closest replacement name |
| UC-04 | Report unused variables | Scope table | Red highlight, suggest return or delete |
| UC-05 | Apply quick fix | Selected fix, version | Edited code, undoable with Ctrl+Z |
| UC-06 | Suggest return variable | Position after `return`, scope | Ghost text containing return expression |
| UC-07 | Suggest variable declaration | Undeclared name, scope | Declaration line to insert |
| UC-08 | Suggest after function edit | Old snapshot, new function | List of locations to update |
| UC-09 | Ask AI | Failing function, error message | Hand off to auto-complete's Patch Error flow |

## 4. File Tree

Analysis lives in `editor/backend/tool/hint/`. Rendering must live in the renderer, so mirror it symmetrically at `editor/frontend/tool/hint/`.

```text
modules/editor/
  backend/
    index.js                  [edit] load hint if directory exists
    tool/hint/                [new]
      index.js                register()
      ipc.js                  hint:analyze, hint:suggest
      parser.js               load web-tree-sitter and grammars
      scope.js                build declaration / usage table
      rules/
        syntax.js             UC-02
        undefined-name.js     UC-03
        unused-variable.js    UC-04
      suggest/
        return-value.js       UC-06
        declare.js            UC-07
        change.js             UC-08, save snapshot
      fixes.js                merge duplicate fixes (c and d)
  frontend/
    index.js                  [edit] load hint
    tool/hint/                [new]
      index.js                register provider
      watch.js                debounce, check version
      markers.js              red highlights
      quick-fix.js            lightbulb, Ask AI button
      inline.js               ghost text
      hint.css
src/preload/index.js          [edit] window.api.hint
package.json                  [edit] add web-tree-sitter and grammars

```

## 5. Implementation Order

1. UC-01, UC-03, UC-04, UC-05
2. UC-02 to catch miss
3. UC-06, UC-07.
4. UC-08, UC-09.
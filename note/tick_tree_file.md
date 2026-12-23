# File-Tree Tick Feature Design for Context Limiting

Design doc v1 · 12/23/2026

## 1. Feature Overview

Users tick files or folders in the sidebar to control what the chat agent can see. The app follows that selection strictly; over- or under-selecting is the user's responsibility.

| Checkbox | Meaning | Clicking It |
| --- | --- | --- |
| Blank (default) | Excluded | Becomes `+` |
| `+` | Included in full; folders include everything inside | Becomes blank |
| Blank (folders only) | Partially included | Becomes `-` |
| `-` | Partially included | Keeps `-` |

Agent rules:

* Full-read commands and the directory tree sent to the agent include only ticked items.
* The agent may only read ticked files (`create` outside the selection is still allowed; `delete` or `update` outside the selection must notify the user).
* The agent can create new files. New files inside a `+` or `-` folder are automatically included in the context.
* If nothing is ticked, the agent receives no files (`create` is prioritized).
* Total ticked content up to 60,000 characters is attached directly. Above that, only the tree is sent and the agent uses `@read` within the ticked set—matching the usage bar at the bottom of the sidebar.
* Binary files, `.git`, `node_modules`, and `.vibe` are never sent.

Auto-complete and hints are unaffected: both features still work in unticked files.

The sidebar adds an `"N files · X %"` line so users can balance their selection themselves.

## 2. Flow

### Ticking

```
Click checkbox (does not open file)
  blank → +,  + → blank,  - stays -
  ▼  IPC tick:toggle { path }
Backend: write rule → clear child rules → recompute parent folder state → save
  ▼  tick:changed
Sidebar: redraw + / - / blank → update usage bar (% of 60,000 characters)

```

Only rules are stored—for example, `src: true`, `src/secret.js: false`. The nearest ancestor rule wins; if no rule applies, the item is excluded. This avoids expanding the entire directory tree.

### Chat in the Explorer Tab

```
Send message
  → tool/code resolves the context-selection service
      no service (feature removed) → run as before
  → build tree with ticked files only (even for "read all")
  → nothing ticked: send no files, remind agent to prioritize @create
  → total <= 100% (60,000 chars): attach content, mark as read
     total > 100%: send tree only, agent uses @read within ticked set
  → validate agent operations
      @read outside selection             → reject
      @create                             → allow
      @update, @patch outside selection   → skip, notify user to tick and resend
      @remove outside selection           → notify, delete only if user clicks Yes
  → files created by agent inside + or - folders → auto-add to context

```

`preread.js` needs to be updated: it currently marks files as read for `@update` even though the agent has not seen their contents.

## 3. Use Cases

| ID | UC Name | Input | Output |
| --- | --- | --- | --- |
| UC-01 | Tick or untick | Path, current state | Saved new rule; `-` folder stays `-` |
| UC-02 | Display state | Visible paths | `+`, `-`, or blank |
| UC-03 | Restore on project reopen | Project folder | Previous ticks restored |
| UC-04 | Preserve ticks on in-app rename/move | Old path, new path | Rules follow new path |
| UC-05 | Display usage bar | Rules, file sizes | File count, % used |
| UC-06 | Build chat context | Project, rules | Filtered tree, file contents |
| UC-07 | Control agent operations | Operation, path | Allow, reject, notify, or ask confirmation |
| UC-08 | Auto-add new files to context | File created by agent, parent folder state | File ticked if parent is `+` or `-` |

v1 Limitations: Renaming or moving files outside the app can desync ticks. For example, a file excluded inside a `+` folder may get picked up again after a rename.

## 4. File Tree

The backend lives in `editor/backend/tool/tick_tree_file/`, and the UI is mirrored symmetrically in the frontend.

```text
modules/editor/
  backend/
    index.js                     [edit] load tool if directory exists
    tool/tick_tree_file/         [new]
      index.js                   register(), expose context-selection service
      ipc.js                     tick:toggle, tick:states, tick:move, tick:summary
      store.js                   persist rules in <project>/.vibe
      rules.js                   compute states, split rules, tick new files
      collect.js                 gather files, content, and usage %
  frontend/
    index.js                     [edit] load tool
    tool/tick_tree_file/         [new]
      index.js
      state.js                   shared state across rows
      tick-box.js                checkbox
      tick-box.css
      usage-bar.js               "N files · X%" bar
      usage-bar.css
    ed-siderbar/
      tree_item/tree-item.template.js   [edit] insert checkbox
      fs-actions.js              [edit] report renames and moves
      sidebar.template.js        [edit] insert usage bar at bottom
modules/chat/backend/tool/code/
  flow.js                        [edit] attach ticked context, tick new files
  deps.js                        [edit] resolve context-selection service
  1.tree/tree.js                 [edit] accept filter
  2.ask/prompt.js                [edit] prioritize @create when nothing is ticked
  4.guard/plan.js                [edit] check operations outside selection
  5.act/commit.js                [edit] ask confirmation for delete outside selection
  5.act/present.js               [edit] out-of-selection notification copy
  5.act/preread.js               [edit] remove implicit read for update
  ops/observe.js                 [edit] block reads outside selection
src/preload/index.js             [edit] window.api.tick

```

## 5. Implementation Order

1. UC-01, UC-02, UC-03: ticking and persistence.
2. UC-07: agent operation controls.
3. UC-06, UC-08: send ticked content, auto-tick new files.
4. UC-04, UC-05.
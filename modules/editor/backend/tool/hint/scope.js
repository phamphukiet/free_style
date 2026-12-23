// scope.js
// Builds a lexical declaration and usage table from a tree-sitter AST.

const FUNCTION_TYPES = new Set([
  "function_definition",
  "function_declaration",
  "function_expression",
  "arrow_function",
  "method_definition",
]);

const SCOPE_TYPES = new Set([
  "module",
  "program",
  ...FUNCTION_TYPES,
  "class_definition",
  "class_declaration",
]);

function makePos(node) {
  return {
    startLine: node.startPosition.row + 1,
    startCol: node.startPosition.column + 1,
    endLine: node.endPosition.row + 1,
    endCol: node.endPosition.column + 1,
    startOffset: node.startIndex,
    endOffset: node.endIndex,
  };
}

function createScope(node, parent = null, kind = "block") {
  return {
    id: `${kind}:${node.startIndex}:${node.endIndex}`,
    kind,
    node,
    parent,
    ...makePos(node),
    declarations: new Map(),
    references: [],
    children: [],
    hasWildcardImport: false,
  };
}

function declareName(scope, node, kind = "variable") {
  if (!node) return;
  const name = node.text;
  if (!name || name === "_") return;
  if (!scope.declarations.has(name)) {
    scope.declarations.set(name, {
      name,
      kind,
      ...makePos(node),
      used: false,
      inReturn: false,
    });
  }
}

function collectPatternIdentifiers(node, out = []) {
  if (!node) return out;
  if (node.type === "identifier") {
    out.push(node);
    return out;
  }
  if (
    node.type === "pattern_list" ||
    node.type === "tuple_pattern" ||
    node.type === "list_pattern" ||
    node.type === "array_pattern" ||
    node.type === "object_pattern" ||
    node.type === "typed_parameter" ||
    node.type === "default_parameter" ||
    node.type === "typed_default_parameter" ||
    node.type === "list_splat_pattern" ||
    node.type === "dictionary_splat_pattern" ||
    node.type === "rest_pattern"
  ) {
    const nameField = node.childForFieldName?.("name");
    if (nameField && nameField.type === "identifier") {
      out.push(nameField);
      return out;
    }
    if (node.type === "default_parameter" || node.type === "typed_default_parameter") {
      const left = node.childForFieldName?.("name") || node.namedChild(0);
      collectPatternIdentifiers(left, out);
      return out;
    }
    for (let i = 0; i < node.namedChildCount; i++) {
      const child = node.namedChild(i);
      if (node.type === "object_pattern" && child.type === "pair_pattern") {
        collectPatternIdentifiers(child.childForFieldName?.("value"), out);
      } else {
        collectPatternIdentifiers(child, out);
      }
    }
  }
  return out;
}

function isPropertyOrKeyIdentifier(node) {
  const parent = node.parent;
  if (!parent) return false;
  if (parent.type === "attribute" && parent.childForFieldName?.("attribute")?.id === node.id) {
    return true;
  }
  if (
    parent.type === "member_expression" &&
    parent.childForFieldName?.("property")?.id === node.id
  ) {
    return true;
  }
  if (parent.type === "pair" && parent.childForFieldName?.("key")?.id === node.id) {
    return true;
  }
  if (parent.type === "keyword_argument" && parent.childForFieldName?.("name")?.id === node.id) {
    return true;
  }
  if (parent.type === "dotted_name" || parent.type === "aliased_import") {
    return true;
  }
  return false;
}

function isDeclarationOnlyIdentifier(node) {
  const parent = node.parent;
  if (!parent) return false;
  if (
    (parent.type === "function_definition" ||
      parent.type === "function_declaration" ||
      parent.type === "class_definition" ||
      parent.type === "class_declaration" ||
      parent.type === "method_definition") &&
    parent.childForFieldName?.("name")?.id === node.id
  ) {
    return true;
  }
  if (parent.type === "variable_declarator" && parent.childForFieldName?.("name")?.id === node.id) {
    return true;
  }
  if (parent.type === "assignment" && parent.childForFieldName?.("left")?.id === node.id) {
    return true;
  }
  if (
    (parent.type === "import_specifier" || parent.type === "import_clause") &&
    parent.type !== "call_expression"
  ) {
    return true;
  }
  return false;
}

function isInsideReturn(node) {
  let cur = node.parent;
  while (cur) {
    if (cur.type === "return_statement") return true;
    if (FUNCTION_TYPES.has(cur.type)) return false;
    cur = cur.parent;
  }
  return false;
}

function resolveDeclaration(scope, name) {
  let cur = scope;
  while (cur) {
    if (cur.declarations.has(name)) {
      return cur.declarations.get(name);
    }
    cur = cur.parent;
  }
  return null;
}

function buildScopeTable({ tree, languageId }) {
  const root = tree.rootNode;
  const rootScope = createScope(root, null, "module");
  const allScopes = [rootScope];
  const functions = [];

  function visit(node, scope) {
    if (!node) return;

    if (node.type === "wildcard_import") {
      scope.hasWildcardImport = true;
    }

    if (node.type === "import_statement" || node.type === "import_from_statement") {
      if (node.text.includes("*")) {
        scope.hasWildcardImport = true;
      }
      for (let i = 0; i < node.namedChildCount; i++) {
        const ch = node.namedChild(i);
        if (ch.type === "dotted_name") {
          const last = ch.namedChild(ch.namedChildCount - 1) || ch;
          declareName(scope, last, "import");
        } else if (ch.type === "aliased_import") {
          const alias = ch.childForFieldName?.("alias");
          declareName(scope, alias || ch.namedChild(ch.namedChildCount - 1), "import");
        } else if (ch.type === "wildcard_import") {
          scope.hasWildcardImport = true;
        }
      }
      return;
    }

    if (node.type === "import_declaration") {
      const clause = node.namedChildren.find((c) => c.type === "import_clause");
      if (clause) {
        const ids = collectPatternIdentifiers(clause);
        ids.forEach((id) => declareName(scope, id, "import"));
        for (let i = 0; i < clause.namedChildCount; i++) {
          const ch = clause.namedChild(i);
          if (ch.type === "identifier") declareName(scope, ch, "import");
          if (ch.type === "named_imports") {
            for (let j = 0; j < ch.namedChildCount; j++) {
              const spec = ch.namedChild(j);
              const alias = spec.childForFieldName?.("alias") || spec.childForFieldName?.("name");
              declareName(scope, alias, "import");
            }
          }
          if (ch.type === "namespace_import") {
            declareName(scope, ch.namedChild(0), "import");
          }
        }
      }
      return;
    }

    if (FUNCTION_TYPES.has(node.type)) {
      const nameNode = node.childForFieldName?.("name");
      if (nameNode) declareName(scope, nameNode, "function");

      const fnScope = createScope(node, scope, "function");
      scope.children.push(fnScope);
      allScopes.push(fnScope);

      const paramsNode = node.childForFieldName?.("parameters");
      const paramNames = [];
      if (paramsNode) {
        for (let i = 0; i < paramsNode.namedChildCount; i++) {
          const ids = collectPatternIdentifiers(paramsNode.namedChild(i));
          ids.forEach((id) => {
            declareName(fnScope, id, "param");
            paramNames.push(id.text);
          });
        }
      } else {
        const singleParam = node.childForFieldName?.("parameter");
        if (singleParam) {
          declareName(fnScope, singleParam, "param");
          paramNames.push(singleParam.text);
        }
      }

      const body = node.childForFieldName?.("body");
      if (body) visit(body, fnScope);

      functions.push({
        name: nameNode ? nameNode.text : "<anonymous>",
        ...makePos(node),
        params: paramNames,
        isAsync: node.text.trimStart().startsWith("async "),
        scope: fnScope,
      });
      return;
    }

    if (node.type === "class_definition" || node.type === "class_declaration") {
      const nameNode = node.childForFieldName?.("name");
      if (nameNode) declareName(scope, nameNode, "class");
      const clsScope = createScope(node, scope, "class");
      scope.children.push(clsScope);
      allScopes.push(clsScope);
      const body = node.childForFieldName?.("body");
      if (body) visit(body, clsScope);
      return;
    }

    if (node.type === "assignment") {
      const right = node.childForFieldName?.("right");
      if (right) visit(right, scope);
      const left = node.childForFieldName?.("left");
      const ids = collectPatternIdentifiers(left);
      ids.forEach((id) => declareName(scope, id, "variable"));
      return;
    }

    if (node.type === "variable_declarator") {
      const val = node.childForFieldName?.("value");
      if (val) visit(val, scope);
      const nameNode = node.childForFieldName?.("name");
      const ids = collectPatternIdentifiers(nameNode);
      ids.forEach((id) => declareName(scope, id, "variable"));
      return;
    }

    if (node.type === "for_statement" || node.type === "for_in_statement") {
      const left = node.childForFieldName?.("left");
      const ids = collectPatternIdentifiers(left);
      ids.forEach((id) => declareName(scope, id, "variable"));
    }

    if (node.type === "identifier" || node.type === "shorthand_property_identifier") {
      if (!isPropertyOrKeyIdentifier(node) && !isDeclarationOnlyIdentifier(node)) {
        const ref = {
          name: node.text,
          ...makePos(node),
          scope,
          isReturn: isInsideReturn(node),
        };
        scope.references.push(ref);
      }
      return;
    }

    for (let i = 0; i < node.namedChildCount; i++) {
      visit(node.namedChild(i), scope);
    }
  }

  visit(root, rootScope);

  for (const sc of allScopes) {
    for (const ref of sc.references) {
      const decl = resolveDeclaration(sc, ref.name);
      if (decl) {
        decl.used = true;
        if (ref.isReturn) decl.inReturn = true;
        ref.resolved = decl;
      }
    }
  }

  return { languageId, rootScope, allScopes, functions };
}

function getScopeAt({ scopeTable, line }) {
  let best = scopeTable.rootScope;
  for (const sc of scopeTable.allScopes) {
    if (line >= sc.startLine && line <= sc.endLine) {
      if (sc.endOffset - sc.startOffset <= best.endOffset - best.startOffset) {
        best = sc;
      }
    }
  }
  return best;
}

function collectInScopeDeclarations({ scopeTable, line }) {
  const scope = getScopeAt({ scopeTable, line });
  const seen = new Set();
  const result = [];
  let cur = scope;
  while (cur) {
    for (const decl of cur.declarations.values()) {
      if (!seen.has(decl.name)) {
        seen.add(decl.name);
        result.push(decl);
      }
    }
    cur = cur.parent;
  }
  return result;
}

module.exports = {
  buildScopeTable,
  getScopeAt,
  collectInScopeDeclarations,
  resolveDeclaration,
};

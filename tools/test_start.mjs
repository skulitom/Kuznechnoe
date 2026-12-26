import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { parseSync } from 'vite'

// Check every module, including paths that an ordinary walk never takes.
const scripts = readdirSync('src', { recursive: true }).filter(name => name.endsWith('.js'))
const isFunction = n => n?.type === 'ArrowFunctionExpression' || n?.type === 'FunctionExpression' || n?.type === 'FunctionDeclaration'
const names = p => !p ? [] : p.type === 'Identifier' ? [p.name] : p.type === 'ObjectPattern' ? p.properties.flatMap(q => names(q.value ?? q.argument))
  : p.type === 'ArrayPattern' ? p.elements.flatMap(names) : names(p.left ?? p.argument)
const children = n => Object.values(n).flatMap(v => !v || typeof v !== 'object' ? [] : Array.isArray(v) ? v.filter(Boolean) : v.type ? [v] : [])
const plain = n => n.type.startsWith('Export') && n.declaration || n
// A `var` belongs to the function around it, however deep it stands.
const vars = n => isFunction(n) ? [] : [...n.type === 'VariableDeclaration' && n.kind === 'var' ? n.declarations.flatMap(d => names(d.id)) : [], ...children(n).flatMap(vars)]
// What a list of statements defines.
const own = list => list.map(plain).flatMap(n => n.type === 'ImportDeclaration' ? n.specifiers.map(s => s.local.name)
  : n.type === 'VariableDeclaration' ? n.declarations.flatMap(d => names(d.id)) : n.id && n.type.endsWith('Declaration') ? [n.id.name] : [])

// Names that a module uses and nobody defines, with their lines.
function undefinedNames(text, known, program = parseSync('module.js', text).program) {
  const found = []
  function walk(n, scope) {
    const inside = (more, ...parts) => { const next = { up: scope, own: new Set(more) }; parts.flat().filter(Boolean).forEach(p => walk(p, next)) }
    const go = (...parts) => parts.flat().filter(Boolean).forEach(p => walk(p, scope))
    const { type } = n
    if (type === 'Identifier') {
      for (let s = scope; s; s = s.up) if (s.own.has(n.name)) return
      if (!known.has(n.name)) found.push(`${n.name}, line ${text.slice(0, n.start).split('\n').length}`)
    } else if (isFunction(n)) inside(['arguments', ...n.id ? [n.id.name] : [], ...n.params.flatMap(names), ...n.body.type === 'BlockStatement' ? [...own(n.body.body), ...n.body.body.flatMap(vars)] : []], n.params, n.body)
    else if (type === 'Program') inside([...own(n.body), ...n.body.flatMap(vars)], n.body)
    else if (type === 'BlockStatement' || type === 'StaticBlock') inside(own(n.body), n.body)
    else if (type === 'SwitchStatement') {
      go(n.discriminant)
      inside(own(n.cases.flatMap(c => c.consequent)), n.cases)
    } else if (type.startsWith('For')) inside(own([n.init ?? n.left].filter(d => d?.type === 'VariableDeclaration')), n.init, n.left, n.test, n.update, n.right, n.body)
    else if (type === 'CatchClause') inside(names(n.param), n.body)
    else if (n.body?.type === 'ClassBody') inside(n.id ? [n.id.name] : [], n.superClass, n.body)
    else if (type === 'MemberExpression') go(n.object, n.computed && n.property)
    else if (type === 'Property' || type === 'MethodDefinition' || type === 'PropertyDefinition') go(n.computed && n.key, n.value)
    else if (type === 'LabeledStatement') go(n.body)
    else if (type === 'ExportNamedDeclaration') n.source || go(n.declaration, n.specifiers.map(s => s.local))
    else if (!['ImportDeclaration', 'ExportAllDeclaration', 'MetaProperty', 'BreakStatement', 'ContinueStatement'].includes(type)) go(children(n))
  }
  walk(program, null)
  return found
}

// What a module needs while it runs for the first time, although it is only defined further down.
function tooEarly(text) {
  const { program } = parseSync('module.js', text), defined = new Map(), bodies = new Map(), found = []
  for (const node of program.body.map(plain)) {
    if (node.type === 'FunctionDeclaration') bodies.set(node.id.name, node)
    if (node.type === 'ClassDeclaration') defined.set(node.id.name, node.end)
    if (node.type === 'VariableDeclaration') for (const d of node.declarations) {
      for (const name of names(d.id)) defined.set(name, d.end)
      if (isFunction(d.init)) bodies.set(d.id.name, d.init)
    }
  }
  const leaves = n => n.type === 'ReturnStatement' || !isFunction(n) && children(n).some(leaves)
  // Whatever runs in any case: no branches, nothing after a branch that leaves, and no functions
  // that are only handed on.
  function certain(n, locals, visit) {
    const go = (...parts) => parts.flat().filter(Boolean).forEach(p => certain(p, locals, visit)), { type } = n
    if (isFunction(n) || type === 'TryStatement') return
    if (type === 'Identifier') locals.has(n.name) || visit(n.name, false)
    else if (type === 'BlockStatement') {
      const end = n.body.findIndex(leaves)
      go(end < 0 ? n.body : n.body.slice(0, end + 1))
    } else if (type === 'IfStatement' || type === 'ConditionalExpression') go(n.test)
    else if (type === 'LogicalExpression') go(n.left)
    else if (type === 'SwitchStatement') go(n.discriminant)
    else if (type === 'WhileStatement') go(n.test)
    else if (type.startsWith('For')) go(n.init, n.right)
    else if (type === 'MemberExpression') go(n.object, n.computed && n.property)
    else if (type === 'Property') go(n.computed && n.key, n.value)
    else if (type === 'VariableDeclarator') go(n.init)
    else if (type === 'CallExpression') {
      go(n.arguments)
      if (n.callee.type === 'Identifier' && !locals.has(n.callee.name)) visit(n.callee.name, true)
      else go(n.callee)
    } else if (!type.startsWith('Class')) go(children(n))
  }
  const all = n => [...own([n]), ...isFunction(n) ? [] : children(n).flatMap(all)]
  for (const node of program.body.map(plain)) {
    if (node.type === 'FunctionDeclaration' || node.type === 'ImportDeclaration') continue
    const seen = new Set()
    const run = (part, locals, way) => certain(part, locals, (name, called) => {
      if (defined.get(name) > node.start && !(node.type === 'VariableDeclaration' && !way.length)) found.push([...way, name].join(' > '))
      if (!called || !bodies.has(name) || seen.has(name)) return
      seen.add(name)
      const { params, body } = bodies.get(name)
      run(body, new Set([...params.flatMap(names), ...children(body).flatMap(all)]), [...way, name])
    })
    run(node, new Set(), [])
  }
  return [...new Set(found)]
}

// A cycle can make a module read a binding before it is initialized. Only
// follow static imports and re-exports here. Lazy imports run later.
function checkImports(graph) {
  const checked = new Set(), path = []
  function visit(file) {
    if (checked.has(file)) return
    if (path.includes(file)) assert.fail('Circular import: ' + [...path.slice(path.indexOf(file)), file].join(' -> '))
    assert.ok(graph.has(file), `${path.at(-1)} imports missing ${file}`)
    path.push(file)
    for (const dependency of graph.get(file)) visit(dependency)
    path.pop()
    checked.add(file)
  }
  for (const file of graph.keys()) visit(file)
}

test('all names are defined and local modules load without circular imports', () => {
  const known = new Set([...Object.getOwnPropertyNames(globalThis), ...`addEventListener cancelAnimationFrame createImageBitmap devicePixelRatio document getComputedStyle getSelection history
    HTMLCanvasElement Image ImageBitmap ImageData innerHeight innerWidth localStorage location matchMedia MutationObserver OffscreenCanvas onmessage Path2D postMessage
    requestAnimationFrame requestIdleCallback ResizeObserver self sessionStorage window Worker WorkerGlobalScope`.split(/\s+/)])
  assert.deepEqual(undefinedNames('const far = { near }\nexport const go = ({ x: y = x }, [z]) => { for (const i of z) y += i.x; return { x: far } }', known), ['near, line 1', 'x, line 2'])
  assert.deepEqual(undefinedNames('let a\nfunction go(b) { try { c = a } catch (e) { return e + b } var c; class D { e() { return D } } switch (a) { case b: const f = 1; return f } }', known), [])
  const graph = new Map()
  for (const file of scripts) {
    const text = readFileSync(join('src', file), 'utf8'), { program } = parseSync(file, text)
    const missing = undefinedNames(text, known, program)
    assert.deepEqual(missing, [], `src/${file}. If a browser knows the name, add it to the list above.`)
    const sources = program.body.map(node => node.source?.value)
    graph.set(file, sources.filter(name => name?.startsWith('.') && name.endsWith('.js')).map(name => join(dirname(file), name)))
  }
  checkImports(graph)
})

test('nothing is used while the page loads before it is defined', () => {
  assert.deepEqual(tooEarly('go()\nfunction go() { return hand() }\nconst hand = () => 1'), ['go > hand'])
  assert.deepEqual(tooEarly('go()\nfunction go() { const far = 1; if (far) return\nlater() }\nlet later'), [])
  assert.deepEqual(tooEarly('const hand = () => 1\ngo()\nfunction go() { hand(); if (hand() > 1) later(); on(() => later) }\nlet later'), [])
  assert.deepEqual(tooEarly(readFileSync('src/main.js', 'utf8')), [])
})

test('no call needs a newer browser than there is for Windows 7', () => {
  // That is Chrome 109. The build changes what it cannot read, but does not add what it lacks.
  const late = /\.(toReversed|toSorted|toSpliced|with|groupBy|withResolvers|fromAsync)\(/g
  for (const file of scripts) assert.deepEqual(readFileSync(join('src', file), 'utf8').match(late) ?? [], [], 'src/' + file)
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { parseSync } from 'vite'

// The page runs a good part of main.js while it is still loading. A function that is called up there
// must not need anything defined further down, or nobody gets past the loading picture.
function tooEarly(text) {
  const { program } = parseSync('main.js', text), defined = new Map(), bodies = new Map(), found = []
  const names = pattern => !pattern ? [] : pattern.type === 'Identifier' ? [pattern.name] : pattern.type === 'ObjectPattern' ? pattern.properties.flatMap(p => names(p.value ?? p.argument))
    : pattern.type === 'ArrayPattern' ? pattern.elements.flatMap(names) : names(pattern.left ?? pattern.argument)
  const isFunction = n => n?.type === 'ArrowFunctionExpression' || n?.type === 'FunctionExpression' || n?.type === 'FunctionDeclaration'
  const plain = node => node.type.startsWith('Export') && node.declaration || node
  for (const node of program.body.map(plain)) {
    if (node.type === 'FunctionDeclaration') bodies.set(node.id.name, node)
    if (node.type === 'ClassDeclaration') defined.set(node.id.name, node.end)
    if (node.type === 'VariableDeclaration') for (const d of node.declarations) {
      for (const name of names(d.id)) defined.set(name, d.end)
      if (isFunction(d.init)) bodies.set(d.id.name, d.init)
    }
  }
  const leaves = n => !!n && typeof n === 'object' && (Array.isArray(n) ? n.some(leaves) : !isFunction(n) && (n.type === 'ReturnStatement' || Object.keys(n).some(key => leaves(n[key]))))
  // Whatever runs in any case: no branches, nothing after a branch that leaves, and no functions
  // that are only handed on.
  function certain(node, own, visit) {
    if (!node || typeof node !== 'object') return
    if (Array.isArray(node)) {
      const end = node.findIndex(leaves)
      return (end < 0 ? node : node.slice(0, end + 1)).forEach(n => certain(n, own, visit))
    }
    const go = (...parts) => parts.forEach(n => certain(n, own, visit))
    if (isFunction(node) || node.type?.startsWith('Class')) return
    if (node.type === 'Identifier') return own.has(node.name) || visit(node.name, false)
    if (node.type === 'IfStatement' || node.type === 'ConditionalExpression') return go(node.test)
    if (node.type === 'LogicalExpression') return go(node.left)
    if (node.type === 'MemberExpression') return go(node.object, node.computed && node.property)
    if (node.type === 'Property') return go(node.computed && node.key, node.value)
    if (['ForStatement', 'ForOfStatement', 'ForInStatement', 'WhileStatement'].includes(node.type)) return go(node.init, node.right, node.type === 'WhileStatement' && node.test)
    if (node.type === 'SwitchStatement') return go(node.discriminant)
    if (node.type === 'TryStatement') return
    if (node.type === 'CallExpression') {
      go(node.arguments)
      return node.callee.type === 'Identifier' && !own.has(node.callee.name) ? visit(node.callee.name, true) : go(node.callee)
    }
    if (node.type === 'VariableDeclarator') return go(node.init)
    for (const key in node) if (key !== 'type' && typeof node[key] === 'object') go(node[key])
  }
  const locals = body => {
    const own = new Set(body.params.flatMap(names))
    const look = n => {
      if (!n || typeof n !== 'object') return
      if (Array.isArray(n)) return n.forEach(look)
      if (n.type === 'VariableDeclarator') names(n.id).forEach(name => own.add(name))
      if (n.type === 'FunctionDeclaration') own.add(n.id.name)
      if (!isFunction(n)) for (const key in n) if (typeof n[key] === 'object') look(n[key])
    }
    look(body.body)
    return own
  }
  for (const node of program.body.map(plain)) {
    if (node.type === 'FunctionDeclaration' || node.type === 'ImportDeclaration') continue
    const seen = new Set(), at = node.start
    const run = (part, own, way) => certain(part, own, (name, called) => {
      if (defined.has(name) && defined.get(name) > at && !(way.length === 0 && node.type === 'VariableDeclaration')) found.push([...way, name].join(' > '))
      if (called && bodies.has(name) && !seen.has(name)) {
        seen.add(name)
        run(bodies.get(name).body, locals(bodies.get(name)), [...way, name])
      }
    })
    run(node.type === 'VariableDeclaration' ? node.declarations.map(d => isFunction(d.init) ? null : d.init) : node, new Set(), [])
  }
  return [...new Set(found)]
}

test('nothing is used while the page loads before it is defined', () => {
  assert.deepEqual(tooEarly('go()\nfunction go() { return hand() }\nconst hand = () => 1'), ['go > hand'])
  assert.deepEqual(tooEarly('const hand = () => 1\ngo()\nfunction go() { later && hand(); if (hand() > 1) later(); on(() => later) }\nlet later'), ['go > later'])
  assert.deepEqual(tooEarly('const hand = () => 1\ngo()\nfunction go() { hand(); if (hand() > 1) later(); on(() => later) }\nlet later'), [])
  assert.deepEqual(tooEarly('go()\nfunction go() { if (!window.town) return\nlater() }\nlet later'), [])
  assert.deepEqual(tooEarly(readFileSync('src/main.js', 'utf8')), [])
})

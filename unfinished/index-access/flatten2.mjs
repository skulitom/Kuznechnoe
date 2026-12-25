// Turns [a, b] patterns and loops over lists into access by index. Second version: every value is checked, parameters too.
import { parseAst } from '/home/user/Kuznechnoe/node_modules/vite/dist/node/index.js'

const skip = new Set(['type', 'start', 'end', 'range', 'loc', 'parent'])
export function flatten(code) {
  const ast = parseAst(code, { lang: 'js' }), count = { pattern: 0, param: 0, loop: 0, assign: 0, rest: 0, kept: 0 }
  let names = 0
  const kids = node => {
    const list = []
    for (const key in node) {
      if (skip.has(key) || key === 'key' && node.shorthand) continue
      const value = node[key]
      if (Array.isArray(value)) { for (const one of value) if (one && typeof one.type === 'string') list.push(one) }
      else if (value && typeof value.type === 'string') list.push(value)
    }
    return list.sort((a, b) => a.start - b.start || b.end - a.end)
  }
  const plain = (node, from = node.start, to = node.end, change) => {
    let text = '', at = from
    for (const child of kids(node)) {
      if (child.start < at || child.end > to) continue
      text += code.slice(at, child.start) + (change?.(child) ?? emit(child))
      at = child.end
    }
    return text + code.slice(at, to)
  }
  const flat = node => node?.type === 'ArrayPattern' && !node.elements.some(one => one?.type === 'RestElement')
  // A list within a list is opened in a second step: [[a, b], c] = x becomes {0: $n, 1: c} = $A(x), {0: a, 1: b} = $A($n).
  function open(node, value) {
    const later = [], one = (part, i) => {
      const inner = part.type === 'AssignmentPattern' ? part.left : part
      if (!flat(inner)) return i + ': ' + emit(part)
      const name = '$n' + names++
      later.push(open(inner, name))
      return i + ': ' + name + (part === inner ? '' : ' = ' + emit(part.right))
    }
    const first = '{' + node.elements.map((part, i) => part && one(part, i)).filter(Boolean).join(', ') + `} = $A(${value}, ${node.elements.length})`
    return [first, ...later].join(', ')
  }
  const rules = {
    VariableDeclarator(node) {
      if (node.id.type === 'ArrayPattern' && !flat(node.id)) count.rest++
      if (!node.init || !flat(node.id)) return
      count.pattern++
      return open(node.id, emit(node.init))
    },
    AssignmentExpression(node) {
      if (!flat(node.left) || node.left.elements.some(one => flat(one) || flat(one?.left))) return
      count.assign++
      return '(' + open(node.left, emit(node.right)) + ')'
    },
    ForOfStatement(node) {
      if (node.await || node.left.type !== 'VariableDeclaration') return
      count.loop++
      const i = '$i' + names, l = '$l' + names++, { id } = node.left.declarations[0]
      return `for (let ${i} = 0, ${l} = $L(${emit(node.right)}); ${i} < ${l}.length; ${i}++) { ${node.left.kind} ${flat(id) ? open(id, `${l}[${i}]`) : emit(id) + ` = ${l}[${i}]`}; ${emit(node.body)}\n}`
    },
  }
  rules.ArrowFunctionExpression = rules.FunctionExpression = rules.FunctionDeclaration = node => {
    if (!node.params.some(flat)) return
    // Values given for missing parameters may use the ones before them.
    if (node.params.some(one => !flat(one) && !['Identifier', 'RestElement'].includes(one.type) && !(one.type === 'ObjectPattern'))) return void count.kept++
    const opened = [], given = node.params.map(one => {
      if (!flat(one)) return
      const name = '$p' + names++
      count.param++
      opened.push(open(one, name))
      return name
    })
    const swap = child => given[node.params.indexOf(child)], head = plain(node, node.start, node.body.start, swap), line = `let ${opened.join(', ')};`
    if (node.body.type === 'BlockStatement') return head + '{ ' + line + emit(node.body).slice(1)
    // Brackets round the value belong to it, but not to the node.
    const arrow = head.lastIndexOf('=>') + 2
    return head.slice(0, arrow) + ' { ' + line + ' return (' + head.slice(arrow) + emit(node.body) + code.slice(node.body.end, node.end) + ') }'
  }
  const emit = node => rules[node.type]?.(node) ?? plain(node)
  return { code: emit({ ...ast, start: 0, end: code.length }), count }
}

// node make.mjs <root> <out> [params|noparams] [loops|noloops] : a copy of a tree with flattened sources
import { readFileSync, writeFileSync, mkdirSync, readdirSync, symlinkSync, existsSync, rmSync } from 'node:fs'
import { flatten } from './flatten2.mjs'
const [root, out, ...flags] = process.argv.slice(2)
rmSync(out, { recursive: true, force: true }); mkdirSync(out + '/src', { recursive: true })
for (const name of readdirSync(root)) if (name !== 'src' && name !== '.git' && name !== 'dist') symlinkSync(root + '/' + name, out + '/' + name)
const all = {}
for (const name of readdirSync(root + '/src')) {
  const from = root + '/src/' + name
  if (!name.endsWith('.js')) { symlinkSync(from, out + '/src/' + name); continue }
  const code = readFileSync(from, 'utf8')
  const { code: flat, count } = flatten(code, { params: !flags.includes('noparams'), loops: !flags.includes('noloops'), patterns: !flags.includes('nopatterns') })
  for (const k in count) all[k] = (all[k] ?? 0) + count[k]
  const used = /\$[AL]\(/.test(flat)
  writeFileSync(out + '/src/' + name, (used ? "import { $A, $L } from './byIndex.js'; " : '') + flat)
}
writeFileSync(out + '/src/byIndex.js', readFileSync('/tmp/claude-0/s/552613861543/scratchpad/flat/byIndex.js'))
console.log(all)

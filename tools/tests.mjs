import { spawnSync } from 'node:child_process'
import { readdirSync } from 'node:fs'
import { availableParallelism } from 'node:os'
import { resolve } from 'node:path'

// Small fixtures covering the page, saved games, movement and shared walks.
const quick = ['back', 'downloads', 'games', 'items', 'joins', 'language', 'slide', 'steps']
const suites = readdirSync('tools').filter(file => /^test_.+\.mjs$/.test(file)).map(file => file.slice(5, -4)).sort()
const args = process.argv.slice(2)
if (args.includes('--list')) {
  console.log(suites.join('\n'))
  process.exit(0)
}

const flags = args.filter(arg => arg === '--watch' || arg.startsWith('--test-name-pattern='))
const names = args.filter(arg => arg !== '--all' && !flags.includes(arg))
const all = args.includes('--all')
const selected = all ? suites : names.length ? [...new Set(names)] : quick
const unknown = selected.filter(name => !suites.includes(name))
if (unknown.length || !selected.length || (all && names.length)) {
  if (unknown.length) console.error('Unknown test suite:', unknown.join(', '))
  console.error('Use npm test, npm test -- <suite> ..., or npm run test:all. See npm test -- --list for names.')
  process.exit(1)
}

// Keep separate processes for suites with fake clocks and browser globals.
// Several build the whole town, so limit memory use on high-core machines.
const jobs = Math.max(1, Math.min(4, availableParallelism() - 1))
const files = selected.map(name => `tools/test_${name}.mjs`)
// Reuse compiled modules across workers and reruns. Each test still executes
// in a fresh process. Keep coverage runs free of cached bytecode.
if (!process.env.NODE_V8_COVERAGE) process.env.NODE_COMPILE_CACHE ??= resolve('.cache/test-compile')
console.log(all ? `All ${files.length} Node suites` : `Running ${selected.join(', ')}`)
const result = spawnSync(process.execPath, ['--test', `--test-concurrency=${jobs}`, ...flags, ...files], { stdio: 'inherit' })
if (result.error) throw result.error
process.exitCode = result.status ?? 1

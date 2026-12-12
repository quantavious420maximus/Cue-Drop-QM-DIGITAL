// Copies the two QM keys from the gitignored .secrets/ folder into the gitignored .env.local, so `next dev` sees them.
// Never prints a value. Run: npm run secrets:local
import { existsSync, readFileSync, writeFileSync } from 'node:fs'

const NAMES = ['ANTHROPIC_API_KEY', 'ELEVENLABS_API_KEY']
const target = '.env.local'
let text = existsSync(target) ? readFileSync(target, 'utf8') : ''
const done = []
for (const name of NAMES) {
  const file = `.secrets/${name}`
  if (!existsSync(file)) continue
  const value = readFileSync(file, 'utf8').trim()
  if (value === '' || /[\r\n"']/.test(value)) continue
  const line = `${name}=${value}`
  const re = new RegExp(`^${name}=.*$`, 'm')
  text = re.test(text) ? text.replace(re, () => line) : `${text}${text === '' || text.endsWith('\n') ? '' : '\n'}${line}\n`
  done.push(name)
}
writeFileSync(target, text, { mode: 0o600 })
console.log(done.length ? `Copied ${done.join(', ')} into ${target} (values not shown).` : 'Nothing copied: no key files found in .secrets/.')

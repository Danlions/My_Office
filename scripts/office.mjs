/** One-step start for buka_kantor.cmd: install, build, connect the agents (asks first), then open the live office. */
import { spawn, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import readline from 'node:readline/promises'
import { fileURLToPath } from 'node:url'
import { connect, installHook, printResults, targets } from './live/connect.mjs'
import { HOME_DIR } from './live/store.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const PORT = Number(process.env.MY_OFFICE_BRIDGE_PORT || 4179)
const URL_OFFICE = `http://127.0.0.1:${PORT}/`
const CHOICE_FILE = path.join(HOME_DIR, 'connect.json')
process.chdir(ROOT)

function npm(...args) {
  const { status } = spawnSync(`npm ${args.join(' ')}`, { stdio: 'inherit', shell: true })
  if (status !== 0) {
    console.error(`\n"npm ${args.join(' ')}" gagal. Kantor tidak dibuka.`)
    process.exit(1)
  }
}

function newest(target) {
  const stat = fs.statSync(target)
  if (!stat.isDirectory()) return stat.mtimeMs
  return Math.max(0, ...fs.readdirSync(target).map((name) => newest(path.join(target, name))))
}

const mtime = (file) => (fs.existsSync(file) ? fs.statSync(file).mtimeMs : 0)

async function askToConnect() {
  if (fs.existsSync(CHOICE_FILE)) {
    // Keep the installed copy in step with the repository
    if (JSON.parse(fs.readFileSync(CHOICE_FILE, 'utf8')).connected) installHook()
    return
  }
  const list = targets()
  if (list.length === 0) return
  console.log('\nSupaya kantor mengikuti pekerjaan asli, catatan kecil dipasang di pengaturan aplikasi ini:')
  for (const { app, file } of list) console.log(`  - ${app}: ${file}`)
  console.log('Yang dicatat hanya nama proyek, nama file, dan jenis kegiatan. Isi prompt dan kode tidak dicatat.')
  console.log('Pengaturan lama dicadangkan. Batalkan kapan saja dengan: npm run connect -- --remove\n')
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout })
  const answer = await rl.question('Sambungkan sekarang? (Y/T) ')
  rl.close()
  const connected = /^\s*(y|ya|yes)\s*$/i.test(answer)
  if (connected) printResults(connect({ list }))
  else console.log('Dilewati. Sambungkan nanti dengan: npm run connect')
  fs.mkdirSync(HOME_DIR, { recursive: true })
  fs.writeFileSync(CHOICE_FILE, JSON.stringify({ connected }))
}

function openBrowser() {
  const [command, args] =
    process.platform === 'win32' ? ['cmd', ['/c', 'start', '', URL_OFFICE]]
    : process.platform === 'darwin' ? ['open', [URL_OFFICE]]
    : ['xdg-open', [URL_OFFICE]]
  spawn(command, args, { stdio: 'ignore', detached: true }).on('error', () => console.log(`Buka ${URL_OFFICE}`)).unref()
}

if (mtime('package-lock.json') > mtime('node_modules/.package-lock.json')) npm('install', '--no-audit', '--no-fund')
if (Math.max(...['src', 'public', 'index.html', 'vite.config.ts', 'package.json'].map(newest)) > mtime('dist/index.html')) npm('run', 'build')
await askToConnect()

const running = await fetch(`${URL_OFFICE}api/health`).then((res) => res.ok, () => false)
if (running) {
  console.log('Kantor sudah berjalan, membuka browser.')
  openBrowser()
} else {
  const { server } = await import('./local-bridge.mjs')
  if (server.listening) openBrowser()
  else server.once('listening', openBrowser)
  console.log('Biarkan jendela ini terbuka selama kantor dipakai.')
}

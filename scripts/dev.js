// Starts the API and the React dev server together.
import { spawn } from 'node:child_process'

const processes = [
  ['--watch', 'scripts/dev-api.js'],
  ['node_modules/vite/bin/vite.js', '--config', 'client/vite.config.js'],
].map((args) => spawn(process.execPath, args, { stdio: 'inherit' }))

let stopping = false
function stopAll(code = 0) {
  if (stopping) return
  stopping = true
  processes.forEach((p) => p.kill())
  process.exit(code)
}

processes.forEach((p) => p.on('exit', (code) => stopAll(code ?? 0)))
process.on('SIGINT', () => stopAll())
process.on('SIGTERM', () => stopAll())

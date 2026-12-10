import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

import fs from 'node:fs'

const adminDirectory = path.dirname(fileURLToPath(import.meta.url))
let apiDirectory = path.resolve(adminDirectory, '../Api')
if (!fs.existsSync(apiDirectory)) {
  const altApi = path.resolve(adminDirectory, '../Api 4.37.02 PM')
  if (fs.existsSync(altApi)) {
    apiDirectory = altApi
  }
}
if (!fs.existsSync(path.join(apiDirectory, 'node_modules/express'))) {
  console.error('API dependencies are not installed. Run `npm ci` in the Api directory, then retry.')
  process.exit(1)
}
if (!fs.existsSync(path.join(adminDirectory, 'node_modules/vite/bin/vite.js'))) {
  console.error('Admin frontend dependencies are not installed. Run `npm ci` in the Admin_Web directory, then retry.')
  process.exit(1)
}

const isApiAlreadyRunning = async () => {
  try {
    const response = await fetch('http://127.0.0.1:5004/api/health', {
      signal: AbortSignal.timeout(1500),
    })
    if (!response.ok) return false

    const body = await response.json()
    return body.success === true && typeof body.message === 'string' && body.message.startsWith('Book Bazar API is running')
  } catch {
    return false
  }
}

const apiAlreadyRunning = await isApiAlreadyRunning()
if (apiAlreadyRunning) {
  console.log('Book Bazar API is already running on port 5004; reusing it.')
}

const processes = [
  ...(!apiAlreadyRunning
    ? [{ name: 'API', command: path.join(apiDirectory, 'server.js'), cwd: apiDirectory }]
    : []),
  { name: 'Admin frontend', command: path.join(adminDirectory, 'node_modules/vite/bin/vite.js'), cwd: adminDirectory },
]

let shuttingDown = false
const children = processes.map(({ name, command, cwd }) => {
  const child = spawn(process.execPath, [command], { cwd, stdio: 'inherit' })

  child.on('error', error => {
    console.error(`${name} failed to start:`, error)
    shutdown(1)
  })
  child.on('exit', (code, signal) => {
    if (!shuttingDown) {
      console.error(`${name} stopped${signal ? ` (${signal})` : ` with exit code ${code}`}.`)
      shutdown(code || 1)
    }
  })

  return child
})

function shutdown(exitCode = 0) {
  if (shuttingDown) return
  shuttingDown = true
  for (const child of children) {
    if (!child.killed) child.kill()
  }
  process.exitCode = exitCode
}

process.on('SIGINT', () => shutdown())
process.on('SIGTERM', () => shutdown())

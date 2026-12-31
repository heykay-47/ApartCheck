import { execFileSync, spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { cp, mkdtemp, readFile, realpath, rm } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { createServer } from 'node:net'
import os from 'node:os'
import path from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'

const START_TIMEOUT_MS = 60_000
const STOP_TIMEOUT_MS = 10_000
const REQUEST_TIMEOUT_MS = 10_000

const interrupted = new AbortController()
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => interrupted.abort(new Error(`stopped by ${signal}`)))
}

const cleanups = []
let failed = false

function reportFailure(name, error) {
  failed = true
  console.error(`verify-release: FAILED at "${name}": ${error.message}`)
}

async function step(name, work) {
  const startedAt = performance.now()
  try {
    interrupted.signal.throwIfAborted()
    const result = await work()
    const seconds = ((performance.now() - startedAt) / 1000).toFixed(1)
    console.log(`verify-release: ok "${name}" ${seconds}s`)
    return result
  } catch (error) {
    reportFailure(name, error)
    throw error
  }
}

async function readRelease(root) {
  const blueprint = await readFile(path.join(root, 'render.yaml'), 'utf8')
  const field = (name) => {
    const match = blueprint.match(new RegExp(`^ +${name}: ([\\w/].*)$`, 'm'))
    if (!match) throw new Error(`render.yaml needs a plain one-line ${name}`)
    return match[1]
  }
  return {
    buildCommand: field('buildCommand'),
    startCommand: field('startCommand'),
    healthCheckPath: field('healthCheckPath'),
    variables: [
      ...blueprint.matchAll(
        /- key: (\w+)\n +(?:value: (?<value>\S+)|sync: false)$/gm,
      ),
    ].map((match) => ({ key: match[1], value: match.groups.value })),
  }
}

function releaseEnvironment(variables, syntheticSecrets) {
  // npm adds this checkout's node_modules/.bin to PATH, which would hide a
  // release install that omits its build tools.
  const systemPath = process.env.PATH.split(path.delimiter)
    .filter((entry) => !entry.includes('node_modules'))
    .join(path.delimiter)
  const environment = {
    PATH: systemPath,
    HOME: process.env.HOME,
    TMPDIR: process.env.TMPDIR,
  }
  for (const { key, value } of variables) {
    environment[key] = value ?? syntheticSecrets[key]
    if (environment[key] === undefined) {
      throw new Error(`verify-release has no synthetic value for ${key}`)
    }
  }
  return environment
}

/** npm and Node also search every parent folder, which would hide a bad install. */
async function assertNoLeakedPackages(root, workspace) {
  const lockfile = await readFile(path.join(root, 'package-lock.json'), 'utf8')
  const declared = Object.entries(JSON.parse(lockfile).packages)
    .filter(([location]) => !location.includes('node_modules'))
    .flatMap(([, { dependencies, devDependencies }]) =>
      Object.keys({ ...dependencies, ...devDependencies }),
    )
  let folder = workspace
  while (folder !== path.dirname(folder)) {
    folder = path.dirname(folder)
    const modules = path.join(folder, 'node_modules')
    const leaked = declared.find((name) => existsSync(path.join(modules, name)))
    if (leaked) {
      throw new Error(
        `${leaked} in ${modules} would leak into the release. Set TMPDIR to a folder outside ${folder}`,
      )
    }
  }
}

async function copyCheckout(root, checkout) {
  const files = execFileSync(
    'git',
    ['ls-files', '-z', '--cached', '--others', '--exclude-standard'],
    { cwd: root, encoding: 'utf8' },
  ).split('\0')
  for (const file of files) {
    const source = path.join(root, file)
    if (file && existsSync(source)) await cp(source, path.join(checkout, file))
  }
}

async function freePort() {
  const server = createServer()
  await new Promise((resolve, reject) => {
    server.once('error', reject).listen(0, resolve)
  })
  const { port } = server.address()
  await new Promise((resolve) => server.close(resolve))
  return port
}

function spawnCommand(command, cwd, env) {
  const child = spawn(command, {
    cwd,
    env,
    shell: true,
    detached: true,
    stdio: ['ignore', 'inherit', 'inherit'],
  })
  cleanups.push([`stop: ${command}`, () => stopProcessGroup(child.pid)])
  return child
}

function signalProcessGroup(pid, signal) {
  try {
    process.kill(-pid, signal)
    return true
  } catch (error) {
    if (error.code === 'ESRCH') return false
    throw error
  }
}

async function stopProcessGroup(pid) {
  signalProcessGroup(pid, 'SIGTERM')
  const deadline = performance.now() + STOP_TIMEOUT_MS
  while (signalProcessGroup(pid, 0)) {
    if (performance.now() > deadline) {
      signalProcessGroup(pid, 'SIGKILL')
      throw new Error(`still running ${STOP_TIMEOUT_MS / 1000}s after SIGTERM`)
    }
    await sleep(50)
  }
}

async function runToCompletion(command, cwd, env) {
  const child = spawnCommand(command, cwd, env)
  await new Promise((resolve, reject) => {
    interrupted.signal.addEventListener('abort', () =>
      reject(interrupted.signal.reason),
    )
    child.once('error', reject)
    child.once('exit', (code, signal) =>
      code === 0
        ? resolve()
        : reject(new Error(`exited with ${signal ?? code}`)),
    )
  })
}

async function waitUntilReady(url, server) {
  const deadline = performance.now() + START_TIMEOUT_MS
  while (performance.now() < deadline) {
    interrupted.signal.throwIfAborted()
    if (server.exitCode !== null || server.signalCode !== null) {
      throw new Error(`exited with ${server.signalCode ?? server.exitCode}`)
    }
    const response = await get(url).catch(() => undefined)
    if (response?.status === 200) return
    await sleep(100)
  }
  throw new Error(`${url} was not ready in ${START_TIMEOUT_MS / 1000}s`)
}

async function get(url) {
  const response = await fetch(url, {
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  })
  return {
    status: response.status,
    contentType: response.headers.get('content-type') ?? '',
    body: await response.text(),
  }
}

function probe(origin, pathname, status, contentType) {
  return step(`GET ${pathname}`, async () => {
    const response = await get(new URL(pathname, origin))
    if (
      response.status !== status ||
      !response.contentType.includes(contentType)
    ) {
      throw new Error(
        `expected ${status} ${contentType}, got ${response.status} ${response.contentType}`,
      )
    }
    return response.body
  })
}

async function startReplicaSet() {
  const requireFromServer = createRequire(
    new URL('../server/package.json', import.meta.url),
  )
  const { MongoMemoryReplSet } = requireFromServer('mongodb-memory-server')
  const replicaSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } })
  cleanups.push(['stop: replica set', () => replicaSet.stop()])
  return replicaSet.getUri()
}

async function verifyRelease(root) {
  const release = await step('read render.yaml', () => readRelease(root))
  const port = await freePort()
  const origin = `http://127.0.0.1:${port}`
  const syntheticSecrets = {
    MONGODB_URI: 'mongodb://127.0.0.1:1/unused-during-build',
    JWT_SECRET: 'synthetic-release-secret-of-32-bytes-or-more',
    APP_BASE_URL: origin,
    CLOUDINARY_CLOUD_NAME: 'synthetic-cloud',
    CLOUDINARY_API_KEY: 'synthetic-key',
    CLOUDINARY_API_SECRET: 'synthetic-secret',
  }

  const checkout = await step('copy to a hidden checkout', async () => {
    const workspace = await mkdtemp(
      path.join(os.tmpdir(), 'apartcheck-release-'),
    )
    cleanups.push([
      'remove the hidden checkout',
      () => rm(workspace, { recursive: true, maxRetries: 3 }),
    ])
    await assertNoLeakedPackages(root, await realpath(workspace))
    const hiddenCheckout = path.join(workspace, '.checkout')
    await copyCheckout(root, hiddenCheckout)
    return hiddenCheckout
  })

  await step(`build: ${release.buildCommand}`, () =>
    runToCompletion(
      release.buildCommand,
      checkout,
      releaseEnvironment(release.variables, syntheticSecrets),
    ),
  )

  syntheticSecrets.MONGODB_URI = await step(
    'start a local replica set',
    startReplicaSet,
  )
  await step(`start: ${release.startCommand}`, () =>
    waitUntilReady(
      new URL(release.healthCheckPath, origin),
      spawnCommand(release.startCommand, checkout, {
        ...releaseEnvironment(release.variables, syntheticSecrets),
        PORT: String(port),
      }),
    ),
  )

  const shell = await probe(origin, '/', 200, 'text/html')
  await probe(origin, '/login', 200, 'text/html')
  const script = await step('find the client script in the HTML', () => {
    const source = shell.match(/<script[^>]+src="([^"]+\.js)"/)?.[1]
    if (!source) throw new Error('no <script src="....js"> in GET /')
    return source
  })
  await probe(origin, script, 200, 'javascript')
  await probe(origin, '/api/verify-release-unknown', 404, 'application/json')
}

const root = path.resolve(
  process.argv[2] ?? path.join(import.meta.dirname, '..'),
)
console.log(`verify-release: Node ${process.versions.node}, ${root}`)
await verifyRelease(root).catch(() => {})
const cleanupStartedAt = performance.now()
for (const [name, cleanup] of cleanups.reverse()) {
  await cleanup().catch((error) => reportFailure(name, error))
}
if (interrupted.signal.aborted && !failed) {
  reportFailure('clean up', interrupted.signal.reason)
}
const cleanupSeconds = ((performance.now() - cleanupStartedAt) / 1000).toFixed(
  1,
)
console.log(
  `verify-release: ${failed ? 'FAILED' : 'passed'}, cleanup ${cleanupSeconds}s`,
)
process.exitCode = failed ? 1 : 0

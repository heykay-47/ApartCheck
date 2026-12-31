import { execFileSync, spawn } from 'node:child_process'
import { chmod, mkdir, mkdtemp, readdir, rm, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'

const verifier = path.resolve(
  import.meta.dirname,
  '../../../scripts/verify-release.mjs',
)

const releaseServer = `
import { createServer } from 'node:http'
const { PORT, NODE_ENV, MONGODB_URI, SHELL_STATUS = '200', IGNORE_SIGTERM } = process.env
if (NODE_ENV !== 'production' || !MONGODB_URI.includes('replicaSet=')) process.exit(9)
if (IGNORE_SIGTERM) process.on('SIGTERM', () => {})
const send = (response, status, type, body) =>
  response.writeHead(status, { 'content-type': type }).end(body)
createServer((request, response) => {
  if (request.url === '/health') return send(response, 200, 'application/json', '{}')
  if (request.url.startsWith('/api/')) return send(response, 404, 'application/json', '{}')
  if (request.url === '/assets/app.js') return send(response, 200, 'text/javascript', '')
  send(response, Number(SHELL_STATUS), 'text/html', '<script type="module" src="/assets/app.js"></script>')
}).listen(PORT)
`

const workspaces: string[] = []

afterEach(async () => {
  await Promise.all(
    workspaces
      .splice(0)
      .map((workspace) => rm(workspace, { recursive: true, force: true })),
  )
})

async function verify({
  buildCommand = 'node --version',
  startCommand = 'node server.mjs',
  environment = '',
  binDirectory = '',
  leakedPackage = '',
  interruptAt = '',
}) {
  const workspace = await mkdtemp(path.join(os.tmpdir(), 'verify-release-'))
  workspaces.push(workspace)
  const repository = path.join(workspace, 'repository')
  const temporary = path.join(workspace, 'tmp')
  await mkdir(repository)
  await mkdir(temporary)
  execFileSync('git', ['init', '--quiet'], { cwd: repository })
  await writeFile(path.join(repository, 'server.mjs'), releaseServer)
  await writeFile(
    path.join(repository, 'render.yaml'),
    `services:
  - type: web
    buildCommand: ${buildCommand}
    startCommand: ${startCommand}
    healthCheckPath: /health
    envVars:
      - key: NODE_ENV
        value: production
      - key: MONGODB_URI
        sync: false
${environment}`,
  )
  await writeFile(
    path.join(repository, 'package-lock.json'),
    JSON.stringify({
      packages: { server: { devDependencies: { 'build-tool': '1.0.0' } } },
    }),
  )
  if (leakedPackage) {
    await mkdir(path.join(workspace, 'node_modules', leakedPackage), {
      recursive: true,
    })
  }
  if (binDirectory) {
    const tool = path.join(workspace, binDirectory, 'omitted-tool')
    await mkdir(path.dirname(tool), { recursive: true })
    await writeFile(tool, '#!/bin/sh\nexit 0\n')
    await chmod(tool, 0o755)
  }

  const child = spawn(process.execPath, [verifier, repository], {
    env: {
      ...process.env,
      TMPDIR: temporary,
      PATH: `${path.join(workspace, binDirectory)}${path.delimiter}${process.env.PATH}`,
    },
  })
  let output = ''
  let interrupted = false
  const collect = (chunk: Buffer) => {
    output += chunk.toString()
    if (interruptAt && !interrupted && output.includes(interruptAt)) {
      interrupted = child.kill('SIGTERM')
    }
  }
  child.stdout.on('data', collect)
  child.stderr.on('data', collect)
  const exitCode = await new Promise((resolve) => child.once('close', resolve))
  return { exitCode, output, leftovers: await readdir(temporary) }
}

describe('verify-release', { timeout: 60_000 }, () => {
  it('passes a release that builds, starts and serves its client', async () => {
    const result = await verify({})

    expect(result.output).toContain('verify-release: passed')
    expect(result).toMatchObject({ exitCode: 0, leftovers: [] })
  })

  it('fails the build when a tool exists only in the calling checkout', async () => {
    const result = await verify({
      buildCommand: 'omitted-tool',
      binDirectory: 'node_modules/.bin',
    })

    expect(result.output).toContain('FAILED at "build: omitted-tool"')
    expect(result).toMatchObject({ exitCode: 1, leftovers: [] })
  })

  it('refuses a temp folder below a dependency of the release', async () => {
    const result = await verify({ leakedPackage: 'build-tool' })

    expect(result.output).toContain('build-tool in ')
    expect(result.output).toContain('would leak into the release')
    expect(result).toMatchObject({ exitCode: 1, leftovers: [] })
  })

  it('accepts a temp folder below an unrelated package', async () => {
    const result = await verify({ leakedPackage: 'unrelated' })

    expect(result).toMatchObject({ exitCode: 0, leftovers: [] })
  })

  it('fails the start when the entrypoint does not exist', async () => {
    const result = await verify({ startCommand: 'node missing.mjs' })

    expect(result.output).toContain('FAILED at "start: node missing.mjs"')
    expect(result).toMatchObject({ exitCode: 1, leftovers: [] })
  })

  it('names the failed request and still cleans up', async () => {
    const result = await verify({
      environment: '      - key: SHELL_STATUS\n        value: 500\n',
    })

    expect(result.output).toContain('FAILED at "GET /"')
    expect(result).toMatchObject({ exitCode: 1, leftovers: [] })
  })

  it('kills and reports a server that ignores SIGTERM', async () => {
    const result = await verify({
      environment: '      - key: IGNORE_SIGTERM\n        value: 1\n',
    })

    expect(result.output).toContain('FAILED at "stop: node server.mjs"')
    expect(result).toMatchObject({ exitCode: 1, leftovers: [] })
  })

  it('stops the running command and cleans up when interrupted', async () => {
    const result = await verify({
      buildCommand: 'echo building && sleep 300',
      interruptAt: 'building\n',
    })

    expect(result.output).toContain('stopped by SIGTERM')
    expect(result).toMatchObject({ exitCode: 1, leftovers: [] })
  })

  it('fails when interrupted after the last request', async () => {
    const result = await verify({
      interruptAt: 'ok "GET /api/verify-release-unknown"',
    })

    expect(result.output).toContain('FAILED at "clean up": stopped by SIGTERM')
    expect(result).toMatchObject({ exitCode: 1, leftovers: [] })
  })
})

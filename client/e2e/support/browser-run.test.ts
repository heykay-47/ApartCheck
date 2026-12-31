// @vitest-environment node
import { mkdtemp, readdir, rm } from 'node:fs/promises'
import { createServer, type AddressInfo, type Server } from 'node:net'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { PrerequisiteError, chooseTempRoot, runOwned } from './browser-run.ts'

const gigabyte = 1024 ** 3
const disk = { writable: true, tmpfs: false, freeBytes: 10 * gigabyte }

describe('chooseTempRoot', () => {
  it('honors a configured directory with enough room', async () => {
    expect(await chooseTempRoot('/configured', async () => disk)).toBe(
      '/configured',
    )
  })

  it.each([
    ['full', { ...disk, freeBytes: gigabyte }],
    ['unwritable', { ...disk, writable: false }],
  ])('rejects a configured directory that is %s', async (_, root) => {
    await expect(
      chooseTempRoot('/configured', async () => root),
    ).rejects.toThrow('TMPDIR=/configured')
  })

  it('skips a tmpfs default for the disk-backed cache directory', async () => {
    const root = await chooseTempRoot(undefined, async (directory) => ({
      ...disk,
      tmpfs: directory === tmpdir(),
    }))
    expect(root).toMatch(/\.cache\/apartcheck-browser$/)
  })

  it('fails when no default directory is usable', async () => {
    await expect(
      chooseTempRoot(undefined, async () => ({ ...disk, tmpfs: true })),
    ).rejects.toThrow(PrerequisiteError)
  })
})

describe('runOwned', () => {
  let tempRoot: string
  let blocker: Server | undefined

  beforeEach(async () => {
    tempRoot = await mkdtemp(path.join(tmpdir(), 'browser-run-test-'))
  })

  afterEach(async () => {
    blocker?.close()
    blocker = undefined
    await rm(tempRoot, { recursive: true, force: true })
  })

  const run = (script: string, ports: number[] = []) =>
    runOwned({
      command: process.execPath,
      args: ['-e', script],
      ports,
      tempRoot,
    })

  it.each([0, 3])('passes through exit code %i after cleanup', async (code) => {
    expect(await run(`process.exit(${code})`)).toBe(code)
    expect(await readdir(tempRoot)).toEqual([])
  })

  it('fails a passing run that leaves MongoDB data, and removes the data', async () => {
    const leak = `fs.mkdirSync(process.env.TMPDIR + '/mongo-mem-leak')`
    expect(await run(leak)).toBe(1)
    expect(await readdir(tempRoot)).toEqual([])
  })

  it('refuses to start while a port is taken', async () => {
    blocker = createServer()
    await new Promise<void>((resolve) =>
      blocker?.listen(0, '127.0.0.1', resolve),
    )
    const { port } = blocker.address() as AddressInfo
    await expect(run('process.exit(0)', [port])).rejects.toThrow(
      `Port ${port} is already in use`,
    )
  })
})

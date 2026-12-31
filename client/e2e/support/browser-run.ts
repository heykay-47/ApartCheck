import { spawn } from 'node:child_process'
import {
  access,
  constants,
  mkdir,
  mkdtemp,
  readdir,
  rm,
  statfs,
} from 'node:fs/promises'
import { createServer } from 'node:net'
import { homedir, tmpdir } from 'node:os'
import path from 'node:path'

export const webPort = 5173
export const apiPort = Number(process.env.E2E_SERVER_PORT ?? 3000)

const minimumFreeBytes = 2 * 1024 ** 3
const linuxTmpfsType = 0x01021994

type TempRoot = { writable: boolean; tmpfs: boolean; freeBytes: number }

export class PrerequisiteError extends Error {}

async function inspectTempRoot(directory: string): Promise<TempRoot> {
  try {
    await mkdir(directory, { recursive: true })
    await access(directory, constants.W_OK | constants.X_OK)
    const { type, bavail, bsize } = await statfs(directory)
    return {
      writable: true,
      tmpfs: type === linuxTmpfsType,
      freeBytes: bavail * bsize,
    }
  } catch {
    return { writable: false, tmpfs: false, freeBytes: 0 }
  }
}

export async function chooseTempRoot(
  configured: string | undefined,
  inspect = inspectTempRoot,
): Promise<string> {
  const hasRoom = (root: TempRoot) =>
    root.writable && root.freeBytes >= minimumFreeBytes

  if (configured) {
    if (hasRoom(await inspect(configured))) return configured
    throw new PrerequisiteError(
      `TMPDIR=${configured} must be writable with 2 GB free. Point TMPDIR at a disk-backed directory or unset it.`,
    )
  }

  const candidates = [
    tmpdir(),
    path.join(homedir(), '.cache', 'apartcheck-browser'),
  ]
  for (const candidate of candidates) {
    const root = await inspect(candidate)
    if (hasRoom(root) && !root.tmpfs) return candidate
  }
  throw new PrerequisiteError(
    `No disk-backed directory with 2 GB free in ${candidates.join(' or ')}. Set TMPDIR to one.`,
  )
}

function portIsFree(port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const probe = createServer()
    probe.once('error', () => resolve(false))
    probe.listen(port, '127.0.0.1', () => probe.close(() => resolve(true)))
  })
}

async function busyPorts(ports: number[]): Promise<number[]> {
  const free = await Promise.all(ports.map(portIsFree))
  return ports.filter((_, index) => !free[index])
}

function runCommand(
  command: string,
  args: string[],
  env: NodeJS.ProcessEnv,
): Promise<number> {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { env, stdio: 'inherit' })
    // Playwright stops its web servers on SIGINT but not on SIGTERM. A terminal
    // delivers Ctrl-C to the child as well, so only SIGTERM needs forwarding.
    const waitForChild = () => undefined
    const interruptChild = () => void child.kill('SIGINT')
    process.on('SIGINT', waitForChild)
    process.on('SIGTERM', interruptChild)
    const stopListening = () => {
      process.off('SIGINT', waitForChild)
      process.off('SIGTERM', interruptChild)
    }
    child.once('error', (error) => {
      stopListening()
      reject(error)
    })
    child.once('close', (code) => {
      stopListening()
      resolve(code ?? 1)
    })
  })
}

/**
 * Runs a command inside its own temp directory and returns its exit code. A
 * passing command still fails when it leaves a listener or MongoDB data behind.
 */
export async function runOwned({
  command,
  args,
  ports,
  tempRoot,
}: {
  command: string
  args: string[]
  ports: number[]
  tempRoot: string
}): Promise<number> {
  const busy = await busyPorts(ports)
  if (busy.length > 0) {
    throw new PrerequisiteError(
      `Port ${busy.join(' and ')} is already in use. Stop its owner; E2E_SERVER_PORT moves only the API port.`,
    )
  }

  const runDirectory = await mkdtemp(path.join(tempRoot, 'apartcheck-'))
  try {
    const exitCode = await runCommand(command, args, {
      ...process.env,
      TMPDIR: runDirectory,
    })
    const leaks = [
      ...(await busyPorts(ports)).map((port) => `a listener on port ${port}`),
      ...(await readdir(runDirectory)).filter((name) =>
        name.startsWith('mongo-mem-'),
      ),
    ]
    if (leaks.length === 0) return exitCode
    process.stderr.write(
      `Browser run did not shut down cleanly. It left ${leaks.join(', ')}.\n`,
    )
    return exitCode || 1
  } finally {
    await rm(runDirectory, { recursive: true, force: true, maxRetries: 5 })
  }
}

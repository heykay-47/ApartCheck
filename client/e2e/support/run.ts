import {
  PrerequisiteError,
  apiPort,
  chooseTempRoot,
  runOwned,
  webPort,
} from './browser-run.ts'

try {
  process.exitCode = await runOwned({
    command: 'playwright',
    args: ['test', ...process.argv.slice(2)],
    ports: [webPort, apiPort],
    tempRoot: await chooseTempRoot(process.env.TMPDIR),
  })
} catch (error) {
  if (!(error instanceof PrerequisiteError)) throw error
  process.stderr.write(`${error.message}\n`)
  process.exitCode = 1
}

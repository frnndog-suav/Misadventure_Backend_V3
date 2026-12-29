import { calibrateEnemies } from './calibrate-enemies'

calibrateEnemies(process.argv[2] ?? 'content', new Date().toISOString())
  .then((message) => process.stdout.write(message + '\n'))
  .catch((error: unknown) => {
    process.stderr.write(
      `Falha na calibragem: ${error instanceof Error ? error.message : String(error)}\n`
    )
    process.exitCode = 1
  })

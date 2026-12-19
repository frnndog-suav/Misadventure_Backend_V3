import {
  formatAbilityMigrationReport,
  migrateAbilities,
} from './migrate-abilities'

/**
 * `npm run migrate:abilities -- [pasta]` (REQ-266, D-210): tira as habilidades
 * de dentro das cartas e as põe em `abilities.json`. Roda uma vez; rodar de
 * novo não muda nada. O relatório também fica em
 * `ability-migration-report.json`.
 */
async function main(): Promise<void> {
  const root = process.argv[2] ?? 'content'
  const report = await migrateAbilities(root, new Date().toISOString())
  process.stdout.write(`${formatAbilityMigrationReport(report)}\n`)
}

main().catch((error: unknown) => {
  process.stderr.write(
    `Falha na migração: ${error instanceof Error ? error.message : String(error)}\n`
  )
  process.exitCode = 1
})

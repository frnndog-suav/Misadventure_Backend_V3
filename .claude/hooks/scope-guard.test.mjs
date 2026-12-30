// Testes da guarda de escopo. Rodar: node --test .claude/hooks/scope-guard.test.mjs
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { homedir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..')
const GUARD = join(ROOT, '.claude', 'hooks', 'scope-guard.mjs')
const CLAUDE_HOME = join(homedir(), '.claude')
const MEMORY = join(CLAUDE_HOME, 'projects', ROOT.replace(/[^a-z0-9]/gi, '-'), 'memory', 'x.md')
const UPLOAD = join(CLAUDE_HOME, 'uploads', 'x', 'a.md')
const OUTSIDE = resolve(ROOT, '..', 'outro-projeto', 'a.ts')
const FRONTEND = 'D:/Github/Misadventure_Frontend_V3'
const TEST_ENV = `node ${FRONTEND}/scripts/test-env.mjs`

const run = (input) => spawnSync(process.execPath, [GUARD], { input, encoding: 'utf8' }).status
const call = (tool_name, tool_input) => run(JSON.stringify({ tool_name, tool_input, cwd: ROOT }))
const bash = (command) => call('Bash', { command })
const ps = (command) => call('PowerShell', { command })

const ALLOWED = 0
const BLOCKED = 2

function cases(name, expected, list) {
  for (const [label, status] of list) test(`${name}: ${label}`, () => assert.equal(status(), expected))
}

cases('permite', ALLOWED, [
  ['ler arquivo do projeto', () => call('Read', { file_path: join(ROOT, 'CLAUDE.md') })],
  ['ler .env.example', () => call('Read', { file_path: join(ROOT, '.env.example') })],
  ['ler anexo do chat', () => call('Read', { file_path: UPLOAD })],
  ['escrever na memória do projeto', () => call('Write', { file_path: MEMORY })],
  ['testes unitários com log', () => bash('npx vitest run src/core --reporter=dot > .vitest/unit.log 2>&1')],
  ['e2e com CONTENT_DIR', () => bash('CONTENT_DIR=test/fixtures/content npm run test:e2e -- controllers/health')],
  ['rota HTTP que parece caminho', () => bash('curl -s http://localhost:3333/parties')],
  ['apagar um arquivo', () => bash('rm .tmp/a.txt')],
  ['push comum (quem pede aprovação é a permissão)', () => bash('git push origin main')],
  ['ligar o ambiente de teste', () => bash(`${TEST_ENV} on`)],
  ['desligar o ambiente de teste', () => bash(`${TEST_ENV} off`)],
  ['limpar a sobra do ambiente de teste', () => bash(`${TEST_ENV} sweep`)],
  ['ler o frontend', () => call('Read', { file_path: `${FRONTEND}/scripts/test-env.mjs` })],
  ['ler o frontend pelo terminal', () => bash(`cat ${FRONTEND}/scripts/test-env.mjs`)],
])

cases('bloqueia', BLOCKED, [
  ['ler fora do projeto', () => call('Read', { file_path: OUTSIDE })],
  ['subir de pasta', () => call('Read', { file_path: '../outro-projeto/a.ts' })],
  ['Glob fora do projeto', () => call('Glob', { pattern: '../**/*.ts' })],
  ['escrever nos anexos', () => call('Write', { file_path: UPLOAD })],
  ['ler segredo', () => call('Read', { file_path: join(ROOT, '.env') })],
  ['ler segredo pelo terminal', () => bash('cat .env.test')],
  ['cat fora do projeto', () => bash('cat ../outro-projeto/a.ts')],
  ['redirecionar para fora', () => bash('echo x > ../a.txt')],
  ['exclusão recursiva', () => bash('rm -rf dist')],
  ['exclusão recursiva no PowerShell', () => ps('Remove-Item dist -Recurse')],
  ['exclusão dentro de outro shell', () => bash('bash -c "rm -rf dist"')],
  ['exclusão em código', () => bash(`node -e "require('fs').rmSync('dist', { recursive: true })"`)],
  ['push forçado', () => bash('git push --force origin main')],
  ['reset --hard', () => bash('git reset --hard HEAD~1')],
  ['git clean', () => bash('git clean -fd')],
  ['instalação global', () => bash('npm install -g typescript')],
  ['administrador', () => bash('sudo ls')],
  ['ambiente de teste com argumento a mais', () => bash(`${TEST_ENV} on --x`)],
  ['ambiente de teste encadeado', () => bash(`${TEST_ENV} on && ls`)],
  ['outro script do frontend', () => bash(`node ${FRONTEND}/scripts/outro.mjs on`)],
  ['editar o frontend', () => call('Edit', { file_path: `${FRONTEND}/scripts/test-env.mjs` })],
  ['criar arquivo no frontend', () => call('Write', { file_path: `${FRONTEND}/novo.md` })],
  ['redirecionar para o frontend', () => bash(`cat CLAUDE.md > ${FRONTEND}/novo.md`)],
  ['copiar para o frontend', () => bash(`cp CLAUDE.md ${FRONTEND}/novo.md`)],
  ['apagar no frontend', () => bash(`rm ${FRONTEND}/novo.md`)],
  ['git no frontend', () => bash(`git -C ${FRONTEND} commit -m x`)],
  ['ler segredo do frontend', () => call('Read', { file_path: `${FRONTEND}/.env` })],
  ['ler pasta vizinha com nome parecido', () => call('Read', { file_path: `${FRONTEND}_2/a.md` })],
  ['entrada que não dá para conferir',() => run('isto não é JSON')],
])

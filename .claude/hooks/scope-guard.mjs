#!/usr/bin/env node
// Guarda de escopo (PreToolUse): o Claude só lê e escreve dentro da raiz deste projeto.
// Sai com 2 para bloquear (a mensagem vai para o Claude) e com 0 para seguir o fluxo normal de permissões.
//
// - Ferramentas de arquivo: confere o caminho real (absoluto, "..", links, maiúsculas, barras).
// - Terminal (Bash/PowerShell): bloqueia o que aponta CLARAMENTE para fora, segredos e comandos destrutivos.
//   É análise de texto: não vê o que um script faz por dentro. Não substitui um sandbox.
import { existsSync, realpathSync } from 'node:fs'
import { homedir } from 'node:os'
import { basename, dirname, join, relative, resolve, isAbsolute } from 'node:path'
import { fileURLToPath } from 'node:url'

const WIN = process.platform === 'win32'
const ROOT = realpathSync.native(resolve(dirname(fileURLToPath(import.meta.url)), '..', '..'))

class Blocked extends Error {}
const block = (msg) => {
  throw new Blocked(msg)
}

// ---------- Caminhos ----------

const HOME_VARS = 'HOME|USERPROFILE|HOMEPATH|APPDATA|LOCALAPPDATA|TEMP|TMP|TMPDIR|PROGRAMFILES|PROGRAMDATA|WINDIR|SYSTEMROOT|SYSTEMDRIVE|PUBLIC|ONEDRIVE'
const VAR = new RegExp(`\\$\\{?(?:env:)?(${HOME_VARS}|PWD|CLAUDE_PROJECT_DIR)\\b\\}?|%(${HOME_VARS}|CD)%`, 'gi')

const expandVars = (s, cwd) =>
  s.replace(VAR, (_, a, b) => {
    const name = (a ?? b).toUpperCase()
    if (name === 'PWD' || name === 'CD') return cwd
    if (name === 'CLAUDE_PROJECT_DIR') return ROOT
    return process.env[name] || homedir()
  })

/** Converte ~, /d/x (Git Bash), /mnt/d/x e \\?\D:\x para um caminho absoluto do Windows. */
function toAbsolute(raw, cwd) {
  let p = raw.replace(/^file:\/\/\/?/i, '').replace(/^[\\/]{2}[?.][\\/]/, '')
  if (/^~([\\/]|$)/.test(p)) p = join(homedir(), p.slice(1))
  if (WIN) {
    const m = /^\/(?:mnt\/|cygdrive\/)?([a-z])(\/.*)?$/i.exec(p)
    if (m) p = `${m[1]}:${m[2] ?? '/'}`
  }
  return resolve(cwd, p)
}

/** Resolve links simbólicos e junções; se o arquivo ainda não existe, resolve a pasta existente mais próxima. */
function realPath(abs) {
  let base = abs
  const rest = []
  for (;;) {
    try {
      return join(realpathSync.native(base), ...rest)
    } catch {
      const parent = dirname(base)
      if (parent === base) return abs
      rest.unshift(basename(base))
      base = parent
    }
  }
}

const fold = (p) => (WIN ? p.toLowerCase() : p)

/** Caminho relativo de `abs` a partir de `folder` (com "/"), ou null se estiver fora dela. */
function within(folder, abs) {
  const rel = relative(fold(realPath(folder)), fold(realPath(abs)))
  return /^\.\.([\\/]|$)/.test(rel) || isAbsolute(rel) ? null : rel.replace(/\\/g, '/')
}

const isInside = (abs) => within(ROOT, abs) !== null

// Exceção autorizada pelo autor (2026-12-29): pastas do próprio Claude Code.
// Só leitura: anexos do chat e saídas longas deste projeto. Leitura e escrita: a memória deste projeto.
const CLAUDE_HOME = join(homedir(), '.claude')
const CLAUDE_PROJECT = join(CLAUDE_HOME, 'projects', ROOT.replace(/[^a-z0-9]/gi, '-'))

function isClaudeFolder(abs, access) {
  if (access !== 'read' && access !== 'edit') return false
  if (within(join(CLAUDE_PROJECT, 'memory'), abs) !== null) return true
  if (access !== 'read') return false
  if (within(join(CLAUDE_HOME, 'uploads'), abs) !== null) return true
  return /^[^/]+\/tool-results(\/|$)/.test(within(CLAUDE_PROJECT, abs) ?? '')
}

// Exceção autorizada pelo autor (2026-12-30): o repositório do frontend, SÓ para leitura.
const FRONTEND = 'D:/Github/Misadventure_Frontend_V3'
const isFrontendRead = (abs, access) => access === 'read' && within(FRONTEND, abs) !== null

// Exceção autorizada pelo autor (2026-12-30): o ambiente de teste (spec D-260), só com o texto exato.
const TEST_ENV_COMMANDS = new Set(['on', 'off', 'sweep'].map((action) => `node ${FRONTEND}/scripts/test-env.mjs ${action}`))

const SECRET =
  /^(\.env(?!\.example$).*|.*\.(pem|key|pfx|p12|jks|keystore|kdbx|ppk|crt|cer|der)|id_(rsa|dsa|ecdsa|ed25519).*|\.netrc|\.pgpass|\.git-credentials|(credentials?|secrets?)(\.(json|ya?ml|txt|toml|ini|env))?)$/i
const isSecret = (p) => p.split(/[\\/:]/).some((part) => SECRET.test(part))

/** `access` ('read' ou 'edit') habilita as exceções (pastas do Claude, leitura do frontend); sem ele, só vale o projeto. */
function checkPath(raw, cwd, access) {
  const p = expandVars(raw, cwd)
  if (isSecret(p)) block(`"${raw}" parece segredo (.env, chave, certificado ou credencial).`)
  const abs = toAbsolute(p, cwd)
  if (!isInside(abs) && !isClaudeFolder(abs, access) && !isFrontendRead(abs, access)) block(`"${raw}" fica fora do projeto (${ROOT}).`)
}

// ---------- Terminal: separar o comando em palavras ----------

/** Divide em palavras e operadores, respeitando aspas. Heredocs saem do texto e voltam em `bodies`. */
function tokenize(src, ps) {
  const bodies = []
  let text = src
  if (ps) {
    text = text.replace(/@(['"])\r?\n([\s\S]*?)\r?\n\1@/g, (_, _q, body) => (bodies.push(body), ' '))
  } else {
    text = text.replace(
      /<<-?[ \t]*(['"]?)([\w.-]+)\1([^\n]*)\n([\s\S]*?)\n[ \t]*\2(?=[ \t]*(?:\r?\n|$|\)))/g,
      (_, _q, _tag, rest, body) => (bodies.push(body), rest)
    )
    text = text.replace(/\\\r?\n/g, ' ')
  }
  const tokens = []
  const nested = []
  let word = null
  const push = () => {
    if (word !== null) tokens.push({ v: word })
    word = null
  }
  const esc = ps ? '`' : '\\'
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (c === esc && i + 1 < text.length) {
      word = (word ?? '') + text[++i]
    } else if (c === "'") {
      let end = text.indexOf("'", i + 1)
      while (ps && end >= 0 && text[end + 1] === "'") end = text.indexOf("'", end + 2)
      if (end < 0) end = text.length
      word = (word ?? '') + text.slice(i + 1, end)
      i = end
    } else if (c === '"') {
      word ??= ''
      let raw = ''
      for (i++; i < text.length && text[i] !== '"'; i++) {
        if (text[i] === esc && (ps || '"\\$`'.includes(text[i + 1]))) i++
        raw += text[i] ?? ''
      }
      word += raw
      for (const m of raw.matchAll(/\$\(([^()]*)\)/g)) nested.push(m[1])
      if (!ps) for (const m of raw.matchAll(/`([^`]*)`/g)) nested.push(m[1])
    } else if (/\s/.test(c) && c !== '\n') {
      push()
    } else if (c === '#' && word === null) {
      while (i + 1 < text.length && text[i + 1] !== '\n') i++
    } else if (c === '>' || c === '<') {
      if (word !== null && /^[\d*]$/.test(word)) word = null
      push()
      while (text[i + 1] === c) i++
      if (text[i + 1] === '&' || text[i + 1] === '|') i++
      tokens.push({ op: c })
    } else if ('\n;|&(){}'.includes(c) || (c === '`' && !ps)) {
      // Chaves coladas em $ ou no meio da palavra (${X}, stash@{0}, {a,b}) fazem parte dela.
      if (c === '{' && (word !== null || /\S/.test(text[i + 1] ?? ' '))) {
        const end = text.indexOf('}', i)
        const stop = end < 0 ? text.length : end
        const part = text.slice(i, stop + 1)
        if (!/[\s;|&]/.test(part)) {
          word = (word ?? '') + part
          i = stop
          continue
        }
      }
      if (c === '(' && word?.endsWith('$')) word = word.slice(0, -1) || null
      push()
      tokens.push({ op: c })
    } else {
      word = (word ?? '') + c
    }
  }
  push()
  return { tokens, bodies, nested }
}

// ---------- Terminal: regras ----------

const words = (s) => new Set(s.split(/\s+/))
const ADMIN = words(
  'sudo doas gsudo su runas reg regedit regsvr32 netsh setx bcdedit takeown icacls cacls schtasks shutdown diskpart dism sfc fsutil powercfg vssadmin wmic net net1 ' +
    'set-executionpolicy new-service set-service start-service stop-service restart-service remove-service set-mppreference add-mppreference ' +
    'enable-windowsoptionalfeature disable-windowsoptionalfeature register-scheduledtask unregister-scheduledtask set-scheduledtask new-netfirewallrule set-netfirewallrule ' +
    'remove-netfirewallrule stop-computer restart-computer new-localuser remove-localuser add-localgroupmember set-acl'
)
const SYSTEM_INSTALLERS = words('winget choco scoop pipx install-module install-package install-script msiexec')
const WRAPPERS = words('env command builtin exec nohup time timeout nice stdbuf xargs then do else if while until ! &')
const FILE_COMMANDS = words(
  'cd pushd chdir set-location sl push-location cat type get-content gc ls dir get-childitem gci tree head tail less more cp copy copy-item cpi mv move move-item mi rm del erase ' +
    'remove-item ri rmdir rd mkdir md new-item ni touch tee set-content add-content out-file ln find rsync robocopy xcopy tar unzip expand-archive code explorer start start-process invoke-item ii'
)
// Comandos que só leem: os únicos que alcançam as pastas do Claude e o frontend pelo terminal.
const READ_ONLY = words('cat head tail wc diff grep ls get-content gc get-childitem gci select-string sls')
const CD = words('cd pushd chdir set-location sl push-location')
const PATTERN_FIRST = words('grep egrep fgrep rg sed awk gawk')
const POSIX_ROOTS = words('tmp etc usr home var root opt proc sys mnt media cygdrive bin sbin ucrt64 mingw64 users')
const CODE_FLAGS = /^(-e|-p|-pe|-c|--eval|--print)$/
const INTERPRETER = /^(node|python\d*|py|deno|bun|perl|ruby|tsx|ts-node)$/

const DESTRUCTIVE_CODE =
  /\brmtree\s*\(|\brm(?:Sync)?\s*\([^;]*\b(?:recursive|force)\s*:\s*true|\brmdir(?:Sync)?\s*\([^;]*recursive|\bDirectory\]::Delete\b/i

/** Código passado na linha de comando (node -e, python -c, heredoc): olha os textos entre aspas. */
function checkCode(code, cwd) {
  if (DESTRUCTIVE_CODE.test(code)) block('exclusão recursiva dentro de código.')
  for (const m of code.matchAll(/(['"`])((?:\\.|(?!\1)[^\\\n])*)\1/g)) {
    const s = m[2].replace(/\\\\/g, '\\')
    if (/\s{2}|^\s|\n/.test(s)) continue
    if (isSecret(s) || /^([a-z]:[\\/]|~[\\/]|\.\.([\\/]|$)|[\\/]{2}\w+[\\/]\w)/i.test(s) || isPosixOutside(s)) checkPath(s, cwd)
  }
}

/** "/tmp/x" e "/c/x" são caminhos; "/parties" (rota) e "/regex/" não são. */
function isPosixOutside(t) {
  const m = /^\/([\w.-]+)(\/|$)/.exec(t)
  if (!m) return false
  if (/^[a-z]$/i.test(m[1])) return WIN && m[2] === '/' && existsSync(`${m[1]}:/`)
  return POSIX_ROOTS.has(m[1].toLowerCase())
}

function checkWord(raw, cwd, { strict, ps, access }) {
  if (/[\n]/.test(raw) || raw.length > 2000) return
  const pieces = new Set([raw])
  for (const p of raw.split(/[=,]/)) pieces.add(p)
  // Caminho colado na opção: -Path:C:\x, -oC:/x
  for (const re of [/^-{1,2}[\w-]+?:(.+)$/, /^-[A-Za-z]((?:[A-Za-z]:|~|\.\.|\/)[\\/]?.*)$/]) {
    const attached = re.exec(raw)
    if (attached) pieces.add(attached[1])
  }
  for (const piece of pieces) {
    const t = expandVars(piece.replace(/^[@"']+|["']+$/g, ''), cwd)
    if (!t || /^(\/dev\/(null|stdin|stdout|stderr|tty|fd\/\d+)|nul|\$null)$/i.test(t)) continue
    if (/^(hk(lm|cu|cr|u|cc)|hkey_\w+|registry:):?/i.test(t) && /[:\\]/.test(t)) block('acesso ao registro do Windows.')
    if (/^[a-z][\w+.-]+:\/\//i.test(t) && !/^file:/i.test(t)) continue
    if (isSecret(t)) checkPath(t, cwd)
    const absolute = /^[a-z]:([\\/]|$)/i.test(t) || /^~([\\/]|$)/.test(t) || /^[\\/]{2}[^\\/]+[\\/]+[^\\/]/.test(t)
    const climbs = t.split(/[\\/]/).includes('..')
    const slash = /^[\\/][^\\/]/.test(t)
    if (slash && !absolute) {
      const real = ps ? t.length > 2 && existsSync(resolve(cwd, t)) : isPosixOutside(t)
      if (real || (strict && !(ps && t.length === 2))) checkPath(t, cwd, access)
      continue
    }
    if (/^~\w/.test(t) && strict) block(`"${raw}" aponta para a pasta de outro usuário.`)
    if (/^[\\/]{2}/.test(t) && !absolute) continue
    // Caminho relativo comum: ainda pode sair do projeto por um link simbólico.
    if (absolute || climbs || !/[*?<>|"\s]/.test(t)) checkPath(t, cwd, access)
  }
}

function checkGit(args) {
  let i = 0
  while (i < args.length && args[i].startsWith('-')) i += /^(-C|-c|--git-dir|--work-tree|--namespace)$/.test(args[i]) ? 2 : 1
  const sub = args[i]
  const rest = args.slice(i + 1)
  if (sub === 'clean') block('git clean.')
  if (sub === 'reset' && rest.includes('--hard')) block('git reset --hard.')
  if (sub === 'push' && rest.some((a) => /^(--force|--mirror)|^-[a-zA-Z]*f|^\+/.test(a))) block('git push forçado.')
  if (sub === 'config' && rest.some((a) => /^--(global|system)$/.test(a))) block('configuração global do Git (fora do projeto).')
}

function checkDelete(cmd, args, shell) {
  const PS_DELETE = /^(remove-item|ri|rm|del|erase|rd|rmdir)$/
  if (shell === 'ps' && PS_DELETE.test(cmd)) {
    if (args.some((a) => /^-(r|re|rec\w*|fo|for\w*|rf|fr)(:.*)?$/i.test(a) || /^\/[sfq]$/i.test(a))) block('exclusão recursiva ou forçada.')
  } else if (shell === 'cmd' && /^(rd|rmdir|del|erase)$/.test(cmd)) {
    if (args.some((a) => /^\/+[sfq]/i.test(a))) block('exclusão recursiva ou forçada.')
  } else if (cmd === 'rm' && args.some((a) => /^-[a-zA-Z]*[rRf]|^--(recursive|force|no-preserve)/.test(a))) {
    block('exclusão recursiva ou forçada.')
  }
  if (cmd === 'find' && args.includes('-delete')) block('exclusão em massa (find -delete).')
  if (cmd === 'rimraf') block('exclusão recursiva (rimraf).')
}

function checkInstall(cmd, args) {
  const first = args.find((a) => !a.startsWith('-')) ?? ''
  const installs = /^(install|uninstall|i|add|remove|update|upgrade)$/
  if (/^(npm|pnpm|yarn|bun)$/.test(cmd) && !/^(run|run-script|test|t|exec)$/.test(first)) {
    if (args.some((a) => /^(-g|--global|--location=global)$/.test(a)) || first === 'global' || first === 'link') block('instalação global.')
  }
  if (SYSTEM_INSTALLERS.has(cmd)) block('instalação no sistema.')
  if (/^pip\d*$/.test(cmd) && installs.test(first)) block('instalação global (pip).')
  if (/^(python\d*|py)$/.test(cmd) && args[0] === '-m' && args[1] === 'pip' && installs.test(args[2] ?? '')) block('instalação global (pip).')
  if (/^(cargo|go|gem)$/.test(cmd) && first === 'install') block('instalação global.')
  if (cmd === 'dotnet' && first === 'tool' && args.some((a) => /^(-g|--global)$/.test(a))) block('instalação global.')
}

function checkCommand(list, state, shell, depth, bodies) {
  const ps = shell === 'ps'
  let i = 0
  // Atribuições (X=valor cmd) e envoltórios (env, timeout, xargs…) antes do comando real.
  while (i < list.length) {
    const w = list[i]
    if (/^\w+=/.test(w)) checkWord(w, state.cwd, { strict: false, ps })
    else if (!WRAPPERS.has(w.toLowerCase()) && !(i > 0 && /^(-.*|\d+[smh]?)$/.test(w))) break
    i++
  }
  if (i >= list.length) return
  const full = list[i]
  const args = list.slice(i + 1)
  const cmd = basename(full.replace(/\\/g, '/')).toLowerCase().replace(/\.(exe|cmd|bat|ps1)$/, '')
  const joined = args.join(' ')

  if (ADMIN.has(cmd) || (cmd === 'sc' && (!ps || /\.exe$/i.test(full)))) block(`comando de administrador ou do sistema (${cmd}).`)
  if (/^(start-process|start|saps)$/.test(cmd) && /-verb[: ]+runas/i.test(joined)) block('execução como administrador.')
  if (/^wsl$/.test(cmd)) block('o WSL usa outro sistema de arquivos, fora do projeto.')
  if (DESTRUCTIVE_CODE.test(list.join(' ')) && !/^(grep|rg|git|echo)$/.test(cmd)) block('exclusão recursiva dentro de código.')

  checkDelete(cmd, args, shell)
  checkInstall(cmd, args)
  if (cmd === 'git') checkGit(args)
  if (cmd === 'npx') {
    const k = args.findIndex((a) => !a.startsWith('-'))
    if (k >= 0) checkDelete(args[k], args.slice(k + 1), shell)
  }
  if (cmd === 'find') {
    const k = args.findIndex((a) => /^-(exec|execdir|ok)$/.test(a))
    if (k >= 0) checkDelete(basename(args[k + 1] ?? ''), args.slice(k + 2), shell)
  }

  // Um shell dentro do outro: analisa o comando interno.
  const inner = (code, sh) => analyze(code, { ...state }, sh, depth + 1)
  if (/^(bash|sh|zsh|dash)$/.test(cmd)) {
    const k = args.findIndex((a) => /^-[a-z]*c$/.test(a))
    if (k >= 0) return inner(args[k + 1] ?? '', 'bash')
    bodies.forEach((b) => inner(b, 'bash'))
  }
  if (/^(powershell|pwsh)$/.test(cmd)) {
    if (args.some((a) => /^-e(nc?\w*|c)?$/i.test(a))) block('comando PowerShell codificado, não dá para conferir.')
    const k = args.findIndex((a) => /^-c(ommand)?$/i.test(a))
    if (k >= 0) return inner(args.slice(k + 1).join(' '), 'ps')
  }
  if (cmd === 'cmd') {
    const k = args.findIndex((a) => /^\/+[ck]$/i.test(a))
    if (k >= 0) return inner(args.slice(k + 1).join(' '), 'cmd')
  }
  if (/^(eval|invoke-expression|iex)$/.test(cmd)) return inner(joined, shell)

  if (CD.has(cmd)) {
    const target = args.find((a) => a === '-' || !/^(-|\/d$)/i.test(a))
    if (target === '-') return
    if (target === undefined && !ps) block('"cd" sem destino vai para a pasta do usuário.')
    if (target !== undefined) {
      checkWord(target, state.cwd, { strict: true, ps })
      state.cwd = toAbsolute(expandVars(target, state.cwd), state.cwd)
    }
    return
  }
  if (/^(echo|printf|write-output|write-host)$/.test(cmd)) return

  // O próprio programa, quando chamado por caminho.
  if (/[\\/]/.test(full)) checkWord(full, state.cwd, { strict: true, ps })
  else if (ps) checkWord(full, state.cwd, { strict: false, ps })

  if (INTERPRETER.test(cmd)) bodies.forEach((b) => checkCode(b, state.cwd))

  const gitGrep = cmd === 'git' && args[0] === 'grep'
  const flagPattern = args.some((a) => /^(-[a-zA-Z]*e|--regexp|--expression|-f|--file)$/.test(a))
  let patternPending = (PATTERN_FIRST.has(cmd) || gitGrep) && !flagPattern
  for (let k = gitGrep ? 1 : 0; k < args.length; k++) {
    const a = args[k]
    const prev = args[k - 1] ?? ''
    if (INTERPRETER.test(cmd) && CODE_FLAGS.test(prev)) {
      checkCode(a, state.cwd)
      continue
    }
    // Mensagens e padrões de busca são texto, não caminhos.
    if (cmd === 'git' && /^(-m|-am|--message|--grep|-S|-G)$/.test(prev)) continue
    if ((PATTERN_FIRST.has(cmd) || gitGrep) && /^(-[a-zA-Z]*e|--regexp|--expression)$/.test(prev)) continue
    if (cmd === 'curl' && /^(-H|--header|-w|--write-out)$/.test(prev)) continue
    if (/^(select-string|sls)$/.test(cmd) && (/^-pattern$/i.test(prev) || (k === 0 && !a.startsWith('-')))) continue
    if (/^-(match|notmatch|replace|split|like|notlike)$/i.test(prev)) continue
    if (patternPending && !a.startsWith('-')) {
      patternPending = false
      continue
    }
    const strict = FILE_COMMANDS.has(cmd) && shell !== 'cmd' && !(ps && /^\/\w$/.test(a))
    checkWord(a, state.cwd, { strict, ps, access: READ_ONLY.has(cmd) ? 'read' : undefined })
  }
}

function analyze(src, state, shell, depth = 0) {
  if (depth > 5) block('comando aninhado demais para conferir.')
  const ps = shell === 'ps'
  const { tokens, bodies, nested } = tokenize(src, shell !== 'bash')
  if (ps && /\]::SetEnvironmentVariable\b[^;\n]*\b(User|Machine)\b/i.test(src)) block('variável de ambiente do sistema.')
  if (ps && /(-r(ec\w*)?\b[^;]*)\|\s*(%|foreach(-object)?)?\s*\{?\s*(remove-item|ri|rm|del|rd)\b/i.test(src)) block('exclusão recursiva.')
  if (ps && tokens.some((t) => t.v && INTERPRETER.test(t.v))) bodies.forEach((b) => checkCode(b, state.cwd))
  let list = []
  const stack = []
  const flush = () => {
    if (list.length) checkCommand(list, state, shell, depth, bodies)
    list = []
  }
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i]
    if (t.op === '>' || t.op === '<') {
      const target = tokens[i + 1]?.v
      if (target !== undefined) {
        if (!/^(\d|-)$/.test(target)) checkWord(target, state.cwd, { strict: true, ps })
        i++
      }
    } else if (t.op) {
      flush()
      if (t.op === '(') stack.push(state.cwd)
      if (t.op === ')' && stack.length) state.cwd = stack.pop()
    } else {
      list.push(t.v)
    }
  }
  flush()
  nested.forEach((n) => analyze(n, { ...state }, shell, depth + 1))
}

// ---------- Entrada ----------

function check({ tool_name: tool, tool_input: input = {}, cwd }) {
  const base = cwd ? toAbsolute(cwd, ROOT) : ROOT
  if (typeof input.command === 'string') {
    if (tool === 'Bash' && TEST_ENV_COMMANDS.has(input.command)) return
    analyze(input.command, { cwd: base }, tool === 'PowerShell' ? 'ps' : 'bash')
    return
  }
  const access = /^(Read|Glob|Grep)$/.test(tool) ? 'read' : 'edit'
  for (const key of ['file_path', 'notebook_path', 'path', 'filePath']) {
    if (typeof input[key] === 'string' && input[key]) checkPath(input[key], base, access)
  }
  // Glob e Grep: o padrão de arquivos também pode subir de pasta ou ser absoluto.
  const from = typeof input.path === 'string' && input.path ? toAbsolute(input.path, base) : base
  const pattern = tool === 'Glob' ? input.pattern : tool === 'Grep' ? input.glob : undefined
  if (typeof pattern === 'string' && pattern) {
    for (const p of [pattern, ...pattern.split(/[{},]/)]) {
      if (/^([a-z]:|~|[\\/])/i.test(p) || p.split(/[\\/]/).includes('..')) checkPath(p, from, access)
    }
  }
}

let raw = ''
process.stdin.on('data', (c) => (raw += c))
process.stdin.on('end', () => {
  try {
    check(JSON.parse(raw))
    process.exit(0)
  } catch (e) {
    const reason = e instanceof Blocked ? e.message : `não consegui conferir a ação (${e instanceof Error ? e.message : String(e)}).`
    console.error(`scope-guard: BLOQUEADO: ${reason}\nNão contorne por outra ferramenta. Se a tarefa precisa mesmo disso, pare e peça ao autor.`)
    process.exit(2)
  }
})

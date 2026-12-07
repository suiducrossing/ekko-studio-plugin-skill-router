import { existsSync } from 'node:fs'
import { homedir, userInfo } from 'node:os'
import { join, resolve } from 'node:path'

export const AGENT_KEYS = ['hermes', 'agy', 'codex', 'claude', 'cursor', 'opencode']
export const CODING_AGENT_KEYS = ['agy', 'codex', 'claude', 'cursor', 'opencode']
export const VALID_SCOPES = ['shared', ...AGENT_KEYS, 'ignore']

export const AGENT_META = {
  hermes: { id: 'hermes', label: 'Hermes', icon: '/coding-agents/hermes.png', readsSharedAgents: false },
  agy: { id: 'agy', label: 'Antigravity', icon: '/coding-agents/antigravity.png', readsSharedAgents: true },
  codex: { id: 'codex', label: 'Codex', icon: '/coding-agents/codex-openai.png', lightBg: true, readsSharedAgents: true },
  claude: { id: 'claude', label: 'Claude Code', icon: '/coding-agents/claude-code.svg', readsSharedAgents: false },
  cursor: { id: 'cursor', label: 'Cursor', icon: '/coding-agents/cursor-logo.png', readsSharedAgents: true },
  opencode: { id: 'opencode', label: 'OpenCode', icon: '/coding-agents/opencode.png', readsSharedAgents: true },
}

export function resolveRealHome(explicitHome) {
  if (explicitHome) return resolve(explicitHome)
  const envHome = homedir()
  if (envHome.includes('/.hermes-web-ui/providers/') || envHome.includes('\\.hermes-web-ui\\providers\\')) {
    try {
      const real = userInfo().homedir
      if (real) return resolve(real)
    } catch {}
  }
  return resolve(envHome)
}

export function resolveHermesHome(home) {
  const base = resolveRealHome(home)
  return !home && process.env.HERMES_HOME ? resolve(process.env.HERMES_HOME) : join(base, '.hermes')
}

export function normalizeProfileName(profile) {
  if (typeof profile !== 'string') return 'default'
  const trimmed = profile.trim()
  if (!trimmed || trimmed === 'default' || trimmed === '.' || trimmed === '..' || /[\\/\0]/.test(trimmed)) {
    return 'default'
  }
  return trimmed
}

export function getHermesSkillsRoot(profile = 'default', home) {
  const hermesHome = resolveHermesHome(home)
  const norm = normalizeProfileName(profile)
  return norm === 'default' ? join(hermesHome, 'skills') : join(hermesHome, 'profiles', norm, 'skills')
}

export function inferHermesProfileFromPath(targetPath, home) {
  if (typeof targetPath !== 'string' || !targetPath) return ''
  const normTarget = resolve(targetPath).replaceAll('\\', '/')
  const hermesHome = resolveHermesHome(home).replaceAll('\\', '/').replace(/\/+$/, '')
  const defaultPrefix = `${hermesHome}/skills/`
  if (normTarget.startsWith(defaultPrefix)) return 'default'
  const profilesPrefix = `${hermesHome}/profiles/`
  if (normTarget.startsWith(profilesPrefix)) {
    const rest = normTarget.slice(profilesPrefix.length)
    const match = rest.match(/^([^/]+)\/skills\//)
    if (match?.[1]) return match[1]
  }
  return ''
}

export function getDefaultRoots(home, profile = 'default') {
  const base = resolveRealHome(home)
  return {
    hermes: getHermesSkillsRoot(profile, home),
    agents: join(base, '.agents', 'skills'),
    agy: join(base, '.gemini', 'config', 'skills'),
    codex: join(base, '.codex', 'skills'),
    claude: join(base, '.claude', 'skills'),
    cursor: join(base, '.cursor', 'skills'),
    opencode: join(base, '.config', 'opencode', 'skills'),
  }
}

export function detectInstalledAgents(roots, home) {
  const base = resolveRealHome(home)
  const probes = {
    agy: [roots.agy, join(base, '.gemini')],
    codex: [roots.codex, join(base, '.codex')],
    claude: [roots.claude, join(base, '.claude')],
    cursor: [roots.cursor, join(base, '.cursor')],
    opencode: [roots.opencode, join(base, '.config', 'opencode')],
  }
  const detected = ['hermes']
  for (const key of CODING_AGENT_KEYS) {
    if (probes[key].some(p => p && existsSync(p))) detected.push(key)
  }
  if (detected.length === 1) {
    return ['hermes', 'agy', 'codex']
  }
  return detected
}

export function getDefaultRules() {
  return [
    {
      id: 'builtin-agy-name',
      pattern: '(?:^|[-_])(?:agy|antigravity)(?:$|[-_])',
      target: 'name',
      scope: 'agy',
      enabled: true,
      note: 'Skills named for Antigravity',
    },
    {
      id: 'builtin-codex-name',
      pattern: '(?:^|[-_])codex(?:$|[-_])',
      target: 'name',
      scope: 'codex',
      enabled: true,
      note: 'Skills named for Codex',
    },
    {
      id: 'builtin-claude-name',
      pattern: '(?:^|[-_])claude(?:$|[-_])',
      target: 'name',
      scope: 'claude',
      enabled: true,
      note: 'Skills named for Claude Code',
    },
    {
      id: 'builtin-cursor-name',
      pattern: '(?:^|[-_])cursor(?:$|[-_])',
      target: 'name',
      scope: 'cursor',
      enabled: true,
      note: 'Skills named for Cursor',
    },
    {
      id: 'builtin-opencode-name',
      pattern: '(?:^|[-_])opencode(?:$|[-_])',
      target: 'name',
      scope: 'opencode',
      enabled: true,
      note: 'Skills named for OpenCode',
    },
    {
      id: 'builtin-hermes-name',
      pattern: '^hermes(?:[-_]|$)',
      target: 'name',
      scope: 'hermes',
      enabled: true,
      note: 'Hermes-specific skills',
    },
    {
      id: 'builtin-devops-shared',
      pattern: '^devops/',
      target: 'path',
      scope: 'shared',
      enabled: true,
      note: 'DevOps category skills default to shared',
    },
  ]
}

export function getDefaultConfig() {
  return {
    autoMode: 'auto_high_confidence',
    confidenceThreshold: 0.85,
    enableLlm: false,
    scanIntervalMinutes: 10,
    debounceMs: 3000,
    enabledAgents: [],
    rules: getDefaultRules(),
  }
}

export function getDefaultState() {
  return {
    initialized: false,
    overrides: {},
    pending: {},
    llmCache: {},
    managedLinks: [],
    recentLogs: [],
  }
}

export function normalizeScope(raw) {
  if (typeof raw !== 'string') return null
  const value = raw.trim().toLowerCase()
  if (value === 'shared' || value === 'all' || value === 'common' || value === 'global') return 'shared'
  if (value === 'hermes') return 'hermes'
  if (value === 'agy' || value === 'antigravity' || value === 'gemini') return 'agy'
  if (value === 'codex') return 'codex'
  if (value === 'claude' || value === 'claude-code' || value === 'claudecode') return 'claude'
  if (value === 'cursor') return 'cursor'
  if (value === 'opencode') return 'opencode'
  if (value === 'ignore' || value === 'none') return 'ignore'
  return null
}

export function trimText(text, maxLength) {
  const value = typeof text === 'string' ? text.trim() : ''
  if (value.length <= maxLength) return value
  return `${value.slice(0, Math.max(0, maxLength - 3))}...`
}

import { validateModel } from '../sdk/harness/contracts.mjs'
import { classifySkill } from './classifier.mjs'
import {
  AGENT_KEYS,
  detectInstalledAgents,
  getDefaultConfig,
  getDefaultRoots,
  getDefaultState,
  getHermesSkillsRoot,
  normalizeProfileName,
  resolveHermesHome,
  trimText,
} from './paths.mjs'
import { applyPlannedActions, computeSkillLinkState, planSkillActions } from './reconciler.mjs'
import { scanAllRoots } from './scanner.mjs'

const MAX_LOGS = 50

function pushLog(state, level, message) {
  const entry = {
    timestamp: Date.now(),
    level,
    message: trimText(message, 950),
  }
  state.recentLogs = [entry, ...(state.recentLogs || [])].slice(0, MAX_LOGS)
}

function cleanOptionalModelRef(ref) {
  if (!ref || typeof ref !== 'object') return undefined
  const out = { provider: String(ref.provider), model: String(ref.model) }
  if (typeof ref.profile === 'string' && ref.profile) out.profile = ref.profile
  if (typeof ref.apiMode === 'string' && ref.apiMode) out.apiMode = ref.apiMode
  return out
}

function sanitizeConfig(raw) {
  const base = getDefaultConfig()
  const merged = {
    autoMode: raw?.autoMode || base.autoMode,
    confidenceThreshold: typeof raw?.confidenceThreshold === 'number' ? raw.confidenceThreshold : base.confidenceThreshold,
    enableLlm: typeof raw?.enableLlm === 'boolean' ? raw.enableLlm : base.enableLlm,
    scanIntervalMinutes: Number.isInteger(raw?.scanIntervalMinutes) ? raw.scanIntervalMinutes : base.scanIntervalMinutes,
    debounceMs: Number.isInteger(raw?.debounceMs) ? raw.debounceMs : base.debounceMs,
    enabledAgents: Array.isArray(raw?.enabledAgents)
      ? [...new Set(raw.enabledAgents.filter(k => AGENT_KEYS.includes(k)))]
      : base.enabledAgents,
    rules: Array.isArray(raw?.rules)
      ? raw.rules.map(r => {
          const item = {
            id: String(r.id),
            pattern: String(r.pattern),
            target: r.target,
            scope: r.scope,
            enabled: Boolean(r.enabled),
          }
          if (typeof r.note === 'string' && r.note.trim()) item.note = trimText(r.note, 300)
          return item
        })
      : base.rules,
  }
  const model = cleanOptionalModelRef(raw?.classifierModel)
  if (model) merged.classifierModel = model
  return merged
}

function sanitizeState(raw) {
  const base = getDefaultState()
  return {
    initialized: Boolean(raw?.initialized),
    overrides: raw?.overrides && typeof raw.overrides === 'object' && !Array.isArray(raw.overrides) ? { ...raw.overrides } : base.overrides,
    pending: raw?.pending && typeof raw.pending === 'object' && !Array.isArray(raw.pending) ? { ...raw.pending } : base.pending,
    llmCache: raw?.llmCache && typeof raw.llmCache === 'object' && !Array.isArray(raw.llmCache) ? { ...raw.llmCache } : base.llmCache,
    managedLinks: Array.isArray(raw?.managedLinks) ? [...new Set(raw.managedLinks.filter(x => typeof x === 'string' && x.length > 0))] : base.managedLinks,
    recentLogs: Array.isArray(raw?.recentLogs) ? raw.recentLogs.slice(0, MAX_LOGS) : base.recentLogs,
  }
}

export function createSkillRouterEngine({ contract, stateStore, roots = null, rootsForProfile = null, home, log = console }) {
  let queue = Promise.resolve()
  const hermesBaseHome = resolveHermesHome(home)

  function resolveProfileRoots(profile = 'default') {
    const norm = normalizeProfileName(profile)
    if (typeof rootsForProfile === 'function') return rootsForProfile(norm)
    if (roots) {
      if (norm === 'default') return roots
      return { ...roots, hermes: getHermesSkillsRoot(norm, home) }
    }
    return getDefaultRoots(home, norm)
  }

  function resolveActiveAgents(config, effectiveRoots) {
    if (Array.isArray(config?.enabledAgents) && config.enabledAgents.length > 0) {
      return [...new Set(['hermes', ...config.enabledAgents.filter(k => AGENT_KEYS.includes(k))])]
    }
    return detectInstalledAgents(effectiveRoots, home)
  }

  function enqueue(fn) {
    const next = queue.then(fn, fn)
    queue = next.catch(() => {})
    return next
  }

  async function loadConfig() {
    const stored = await stateStore.get('config')
    const cfg = sanitizeConfig(stored)
    return validateModel(contract, 'routerConfig', cfg)
  }

  async function saveConfig(input) {
    const validated = validateModel(contract, 'routerConfig', sanitizeConfig(input))
    await stateStore.set('config', validated)
    return validated
  }

  function profileStateKey(profile) {
    const norm = normalizeProfileName(profile)
    return norm === 'default' ? 'state' : `profile:${norm}`
  }

  async function loadState(profile = 'default') {
    const norm = normalizeProfileName(profile)
    const key = profileStateKey(norm)
    const stored = await stateStore.get(key)
    const st = sanitizeState(stored)
    if (norm !== 'default') {
      const globalStored = await stateStore.get('state')
      const globalLinks = Array.isArray(globalStored?.managedLinks)
        ? globalStored.managedLinks.filter(x => typeof x === 'string' && x.length > 0)
        : []
      st.managedLinks = [...new Set([...globalLinks, ...st.managedLinks])]
    }
    return validateModel(contract, 'routerState', st)
  }

  async function saveState(state, profile = 'default') {
    const norm = normalizeProfileName(profile)
    const key = profileStateKey(norm)
    const validated = validateModel(contract, 'routerState', sanitizeState(state))
    await stateStore.set(key, validated)
    if (norm !== 'default') {
      const globalStored = await stateStore.get('state')
      const globalState = sanitizeState(globalStored)
      globalState.managedLinks = [...new Set(validated.managedLinks)]
      await stateStore.set('state', validateModel(contract, 'routerState', globalState))
    }
    return validated
  }

  async function evaluateAll({ config, state, host, isBaselinePass, reclassify, allowLlm, profile = 'default', effectiveRoots }) {
    const activeAgents = resolveActiveAgents(config, effectiveRoots)
    const scanned = await scanAllRoots(effectiveRoots, { hermesBaseHome })
    const managedSet = new Set(state.managedLinks)
    const items = []
    const allActions = []
    const decisions = new Map()
    let newCount = 0

    for (const skill of scanned.values()) {
      const decision = await classifySkill(skill, {
        config,
        state,
        host: allowLlm ? host : null,
        log,
        isBaselinePass,
        reclassify,
      })
      decisions.set(skill.name, decision)
      if (decision.isNew) newCount += 1

      const actions = await planSkillActions(skill, decision, effectiveRoots, managedSet, activeAgents, { profile, home })
      allActions.push(...actions)

      const links = await computeSkillLinkState(skill)
      const hasConflict = actions.some(a => a.op === 'skip_conflict')
      const hasBroken = Boolean(skill.brokenLinkPath) || Object.values(links).includes('symlink_broken')
      const hasDrift = actions.some(a => a.op !== 'skip_conflict')

      let status = 'synced'
      if (hasConflict) status = 'conflict'
      else if (decision.needsReview) status = 'pending'
      else if (hasBroken) status = 'broken'
      else if (hasDrift) status = 'drift'

      const existingMeta = state.overrides[skill.name] || state.pending[skill.name]
      const item = {
        name: skill.name,
        sourcePath: skill.sourcePath,
        sourceRoot: skill.sourceRoot,
        relativePath: trimText(skill.relativePath, 500),
        description: trimText(skill.description, 1000),
        contentHash: skill.contentHash,
        effectiveScope: decision.scope,
        classificationSource: decision.source,
        confidence: decision.confidence,
        reason: trimText(decision.reason, 1000),
        status,
        links,
        updatedAt: existingMeta?.updatedAt || Date.now(),
        bundled: Boolean(skill.bundled),
      }
      if (skill.brokenLinkPath) item.brokenLinkPath = trimText(skill.brokenLinkPath, 1000)
      if (skill.brokenTarget) item.brokenTarget = trimText(skill.brokenTarget, 1000)
      items.push(item)
    }

    return { scanned, decisions, items, allActions, newCount }
  }

  function buildSummary(items) {
    const summary = {
      total: items.length,
      shared: 0,
      hermes: 0,
      agy: 0,
      codex: 0,
      claude: 0,
      cursor: 0,
      opencode: 0,
      ignore: 0,
      pending: 0,
      drift: 0,
      broken: 0,
      conflict: 0,
      bundledHidden: 0,
    }
    for (const item of items) {
      if (Object.hasOwn(summary, item.effectiveScope)) summary[item.effectiveScope] += 1
      if (item.status === 'pending') summary.pending += 1
      if (item.status === 'drift') summary.drift += 1
      if (item.status === 'broken') summary.broken += 1
      if (item.status === 'conflict') summary.conflict += 1
      if (item.bundled && item.effectiveScope === 'hermes' && item.classificationSource !== 'manual') {
        summary.bundledHidden += 1
      }
    }
    return summary
  }

  async function getDashboard({ profile = 'default' } = {}) {
    return enqueue(async () => {
      const normProfile = normalizeProfileName(profile)
      const effectiveRoots = resolveProfileRoots(normProfile)
      const config = await loadConfig()
      const state = await loadState(normProfile)
      const isBaselinePass = !state.initialized
      const { items, allActions } = await evaluateAll({
        config,
        state,
        host: null,
        isBaselinePass,
        reclassify: false,
        allowLlm: false,
        profile: normProfile,
        effectiveRoots,
      })

      return validateModel(contract, 'dashboardSnapshot', {
        profile: normProfile,
        initialized: state.initialized,
        config,
        activeAgents: resolveActiveAgents(config, effectiveRoots),
        roots: effectiveRoots,
        summary: buildSummary(items),
        skills: items,
        previewActions: allActions,
        recentLogs: state.recentLogs,
      })
    })
  }

  async function reconcile(input = {}, { host = null, trigger = 'manual', emit = null, profile = 'default' } = {}) {
    return enqueue(async () => {
      const normProfile = normalizeProfileName(profile)
      const effectiveRoots = resolveProfileRoots(normProfile)
      const parsedInput = validateModel(contract, 'reconcileInput', input || {})
      const config = await loadConfig()
      const state = await loadState(normProfile)

      const isBaselinePass = !state.initialized
      const wantsInit = Boolean(parsedInput.initializeBaseline)
      // Safety gate: before baseline is initialized, never write disk unless initializeBaseline is explicitly true
      const effectiveDryRun = Boolean(parsedInput.dryRun) || (isBaselinePass && !wantsInit)

      const { decisions, items, allActions, newCount } = await evaluateAll({
        config,
        state,
        host,
        isBaselinePass,
        reclassify: Boolean(parsedInput.reclassify),
        allowLlm: !isBaselinePass,
        profile: normProfile,
        effectiveRoots,
      })

      const now = Date.now()
      let appliedCount = 0
      let errors = []

      if (!effectiveDryRun) {
        const managedSet = new Set(state.managedLinks)
        const result = await applyPlannedActions(allActions, managedSet)
        appliedCount = result.appliedCount
        errors = result.errors
        state.managedLinks = [...managedSet]

        if (isBaselinePass && wantsInit) {
          state.initialized = true
        }

        for (const item of items) {
          const decision = decisions.get(item.name)
          if (!decision) continue
          if (decision.needsReview) {
            state.pending[item.name] = {
              scope: decision.scope,
              source: decision.source,
              confidence: decision.confidence,
              reason: decision.reason,
              updatedAt: now,
            }
          } else {
            delete state.pending[item.name]
            if (!state.overrides[item.name] || state.overrides[item.name].source !== 'manual') {
              state.overrides[item.name] = {
                scope: decision.scope,
                source: decision.source,
                confidence: decision.confidence,
                reason: decision.reason,
                updatedAt: now,
              }
            }
          }
        }

        // Remove stale pending entries for deleted skills
        const aliveNames = new Set(items.map(i => i.name))
        for (const key of Object.keys(state.pending)) {
          if (!aliveNames.has(key)) delete state.pending[key]
        }

        pushLog(
          state,
          errors.length > 0 ? 'warn' : 'info',
          `[${trigger}@${normProfile}] 扫描 ${items.length} 个技能，执行 ${appliedCount} 项软链操作，待审 ${Object.keys(state.pending).length} 项${errors.length ? `，错误 ${errors.length} 项` : ''}`,
        )
        await saveState(state, normProfile)
      }

      const summary = buildSummary(items)
      const report = validateModel(contract, 'reconcileReport', {
        dryRun: effectiveDryRun,
        initializedBaseline: state.initialized,
        timestamp: now,
        scannedCount: items.length,
        newCount,
        pendingCount: summary.pending,
        brokenCount: summary.broken,
        conflictCount: summary.conflict,
        appliedCount,
        actions: allActions,
        errors,
      })

      if (!effectiveDryRun && typeof emit === 'function') {
        emit(
          'skills.updated',
          validateModel(contract, 'statusEvent', {
            reason: trigger,
            timestamp: now,
            pendingCount: summary.pending,
            driftCount: summary.drift,
            brokenCount: summary.broken,
          }),
        )
      }

      return report
    })
  }

  async function setScope(input, { trigger = 'set-scope', emit = null, profile = 'default' } = {}) {
    return enqueue(async () => {
      const normProfile = normalizeProfileName(profile)
      const effectiveRoots = resolveProfileRoots(normProfile)
      const parsed = validateModel(contract, 'setScopeInput', input)
      const state = await loadState(normProfile)
      const now = Date.now()
      state.overrides[parsed.name] = {
        scope: parsed.scope,
        source: 'manual',
        confidence: 1,
        reason: `用户手动指定为 ${parsed.scope}`,
        updatedAt: now,
      }
      delete state.pending[parsed.name]

      const config = await loadConfig()
      const activeAgents = resolveActiveAgents(config, effectiveRoots)
      const applyNow = parsed.applyNow !== false
      const scanned = await scanAllRoots(effectiveRoots, { hermesBaseHome })
      const skill = scanned.get(parsed.name)
      let actions = []
      let appliedCount = 0
      let errors = []

      if (skill) {
        const managedSet = new Set(state.managedLinks)
        actions = await planSkillActions(
          skill,
          { scope: parsed.scope, source: 'manual', confidence: 1, reason: 'Manual override', needsReview: false },
          effectiveRoots,
          managedSet,
          activeAgents,
          { profile: normProfile, home, forceOverwrite: parsed.force === true },
        )
        if (applyNow) {
          const result = await applyPlannedActions(actions, managedSet)
          appliedCount = result.appliedCount
          errors = result.errors
          state.managedLinks = [...managedSet]
        }
      } else {
        errors.push(`Skill not found on disk: ${parsed.name}`)
      }

      pushLog(state, errors.length ? 'warn' : 'info', `[${trigger}@${normProfile}] ${parsed.name} -> ${parsed.scope}（应用 ${appliedCount} 项软链变更）`)
      await saveState(state, normProfile)

      const report = validateModel(contract, 'reconcileReport', {
        dryRun: !applyNow,
        initializedBaseline: state.initialized,
        timestamp: now,
        scannedCount: scanned.size,
        newCount: 0,
        pendingCount: Object.keys(state.pending).length,
        brokenCount: 0,
        conflictCount: actions.filter(a => a.op === 'skip_conflict').length,
        appliedCount,
        actions,
        errors,
      })

      if (typeof emit === 'function') {
        emit(
          'skills.updated',
          validateModel(contract, 'statusEvent', {
            reason: trigger,
            timestamp: now,
            pendingCount: Object.keys(state.pending).length,
            driftCount: 0,
            brokenCount: 0,
          }),
        )
      }

      return report
    })
  }

  async function batchSetScope(input, { trigger = 'batch-set-scope', emit = null, profile = 'default' } = {}) {
    return enqueue(async () => {
      const normProfile = normalizeProfileName(profile)
      const effectiveRoots = resolveProfileRoots(normProfile)
      const parsed = validateModel(contract, 'batchSetScopeInput', input)
      const config = await loadConfig()
      const activeAgents = resolveActiveAgents(config, effectiveRoots)
      const state = await loadState(normProfile)
      const now = Date.now()
      const applyNow = parsed.applyNow !== false
      const scanned = await scanAllRoots(effectiveRoots, { hermesBaseHome })
      const managedSet = new Set(state.managedLinks)
      const allActions = []
      let appliedCount = 0
      const errors = []

      for (const name of [...new Set(parsed.names)]) {
        state.overrides[name] = {
          scope: parsed.scope,
          source: 'manual',
          confidence: 1,
          reason: `Manual override -> ${parsed.scope}`,
          updatedAt: now,
        }
        delete state.pending[name]
        const skill = scanned.get(name)
        if (!skill) {
          errors.push(`Skill not found on disk: ${name}`)
          continue
        }
        const actions = await planSkillActions(
          skill,
          { scope: parsed.scope, source: 'manual', confidence: 1, reason: 'Manual override', needsReview: false },
          effectiveRoots,
          managedSet,
          activeAgents,
          { profile: normProfile, home },
        )
        allActions.push(...actions)
        if (applyNow) {
          const res = await applyPlannedActions(actions, managedSet)
          appliedCount += res.appliedCount
          errors.push(...res.errors)
        }
      }

      state.managedLinks = [...managedSet]
      pushLog(state, errors.length ? 'warn' : 'info', `[${trigger}@${normProfile}] ${parsed.names.length} skills -> ${parsed.scope} (applied ${appliedCount})`)
      await saveState(state, normProfile)

      const report = validateModel(contract, 'reconcileReport', {
        dryRun: !applyNow,
        initializedBaseline: state.initialized,
        timestamp: now,
        scannedCount: scanned.size,
        newCount: 0,
        pendingCount: Object.keys(state.pending).length,
        brokenCount: 0,
        conflictCount: allActions.filter(a => a.op === 'skip_conflict').length,
        appliedCount,
        actions: allActions,
        errors,
      })

      if (typeof emit === 'function') {
        emit(
          'skills.updated',
          validateModel(contract, 'statusEvent', {
            reason: trigger,
            timestamp: now,
            pendingCount: Object.keys(state.pending).length,
            driftCount: 0,
            brokenCount: 0,
          }),
        )
      }

      return report
    })
  }

  async function approvePending(input, { emit = null, profile = 'default' } = {}) {
    const normProfile = normalizeProfileName(profile)
    const parsed = validateModel(contract, 'approvePendingInput', input)
    const state = await loadState(normProfile)
    const pendingItem = state.pending[parsed.name]
    const targetScope = parsed.scope || pendingItem?.scope
    if (!targetScope) {
      throw new Error(`No pending suggestion found for ${parsed.name}; specify scope explicitly`)
    }
    return setScope({ name: parsed.name, scope: targetScope, applyNow: true }, { trigger: 'approve-pending', emit, profile: normProfile })
  }

  async function listSkills(input = {}, { profile = 'default' } = {}) {
    const parsed = validateModel(contract, 'toolListInput', input || {})
    const dashboard = await getDashboard({ profile })
    const q = parsed.query ? parsed.query.toLowerCase() : ''
    const filtered = dashboard.skills.filter(item => {
      if (parsed.scope && item.effectiveScope !== parsed.scope) return false
      if (parsed.status && item.status !== parsed.status) return false
      if (q && !item.name.toLowerCase().includes(q) && !item.description.toLowerCase().includes(q)) return false
      return true
    })

    return validateModel(contract, 'toolListOutput', {
      profile: dashboard.profile,
      initialized: dashboard.initialized,
      total: filtered.length,
      skills: filtered.slice(0, 500).map(item => ({
        name: item.name,
        effectiveScope: item.effectiveScope,
        classificationSource: item.classificationSource,
        status: item.status,
        sourcePath: item.sourcePath,
        reason: trimText(item.reason, 500),
      })),
    })
  }

  return {
    roots: resolveProfileRoots('default'),
    resolveProfileRoots,
    loadConfig,
    saveConfig,
    loadState,
    getDashboard,
    reconcile,
    setScope,
    batchSetScope,
    approvePending,
    listSkills,
  }
}

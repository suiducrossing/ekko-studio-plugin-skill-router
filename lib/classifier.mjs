import { CODING_AGENT_KEYS, normalizeScope, trimText } from './paths.mjs'

function matchRule(rule, skill) {
  if (!rule.enabled) return false
  let regex
  try {
    regex = new RegExp(rule.pattern, 'i')
  } catch {
    return false
  }
  if (rule.target === 'name') return regex.test(skill.name)
  if (rule.target === 'path') return regex.test(skill.relativePath || skill.sourcePath)
  if (rule.target === 'content') return regex.test(skill.bodyPreview || skill.description)
  return false
}

export function inferBaselineScope(skill) {
  const hasAgents = (skill.entriesByRoot.agents?.length || 0) > 0
  const hasAgy = (skill.entriesByRoot.agy?.length || 0) > 0
  const hasHermes = (skill.entriesByRoot.hermes?.length || 0) > 0

  if (hasAgents) {
    return { scope: 'shared', reason: 'Baseline: already in shared ~/.agents/skills' }
  }
  if (hasAgy) {
    const isAgyOnlyName = /(?:^|[-_])(?:agy|antigravity)(?:$|[-_])/i.test(skill.name)
    if (isAgyOnlyName) {
      return { scope: 'agy', reason: 'Baseline: Antigravity-specific skill' }
    }
    if (skill.brokenLinkPath && skill.sourcePath) {
      return { scope: 'shared', reason: 'Baseline: broken link resolved to canonical source, migrating to shared' }
    }
    return { scope: 'shared', reason: 'Baseline: migrating existing AGY skill to shared ~/.agents/skills' }
  }
  for (const key of ['codex', 'claude', 'cursor', 'opencode']) {
    if ((skill.entriesByRoot[key]?.length || 0) > 0 && !hasHermes) {
      return { scope: key, reason: `Baseline: found exclusively in ${key}` }
    }
  }
  if (hasHermes) {
    return { scope: 'hermes', reason: 'Baseline: pre-existing Hermes skill (protected)' }
  }
  return { scope: 'hermes', reason: 'Baseline: default to Hermes' }
}

function extractResponseText(response) {
  if (!response || typeof response !== 'object') return ''
  if (typeof response.output_text === 'string' && response.output_text.trim()) {
    return response.output_text.trim()
  }
  const parts = []
  if (Array.isArray(response.output)) {
    for (const item of response.output) {
      if (!item || typeof item !== 'object') continue
      if (typeof item.text === 'string') parts.push(item.text)
      if (Array.isArray(item.content)) {
        for (const block of item.content) {
          if (block && typeof block.text === 'string') parts.push(block.text)
        }
      }
    }
  }
  return parts.join('\n').trim()
}

function parseLlmJson(text) {
  if (!text) return null
  const jsonMatch = text.match(/\{[\s\S]*\}/)
  if (!jsonMatch) return null
  try {
    const parsed = JSON.parse(jsonMatch[0])
    const scope = normalizeScope(parsed.scope)
    if (!scope) return null
    const rawConf = Number(parsed.confidence)
    const confidence = Number.isFinite(rawConf) ? Math.min(1, Math.max(0, rawConf)) : 0.6
    const reason = trimText(typeof parsed.reason === 'string' ? parsed.reason : '模型建议分类', 300)
    return { scope, confidence, reason }
  } catch {
    return null
  }
}

async function resolveCatalogModelId(host, modelRef) {
  if (!modelRef?.model) return null
  try {
    const catalog = await host.models.list()
    const items = Array.isArray(catalog?.data) ? catalog.data : Array.isArray(catalog?.models) ? catalog.models : []
    const exactId = items.find(item => item && item.id === modelRef.model)
    if (exactId) return exactId.id
    const byProviderAndModel = items.find(
      item => item && item.provider === modelRef.provider && (item.model === modelRef.model || item.name === modelRef.model),
    )
    if (byProviderAndModel?.id) return byProviderAndModel.id
    const composite = `${modelRef.provider}/${modelRef.model}`
    const byComposite = items.find(item => item && item.id === composite)
    if (byComposite) return byComposite.id
  } catch {
    // Fall back to raw modelRef.model if catalog query fails
  }
  return modelRef.model
}

export async function classifyWithLlm(skill, config, state, host, log) {
  if (!config.enableLlm || !config.classifierModel || !host?.models?.respond) {
    return null
  }
  const cacheKey = skill.contentHash ? `${config.classifierModel.provider}:${config.classifierModel.model}:${skill.contentHash}` : ''
  if (cacheKey && state.llmCache[cacheKey]) {
    return { ...state.llmCache[cacheKey], fromCache: true }
  }

  const catalogModel = await resolveCatalogModelId(host, config.classifierModel)
  if (!catalogModel) return null

  const prompt = [
    'You classify AI agent skills into one target scope for a workstation using Hermes and coding agents (Antigravity, Codex, Claude Code, Cursor, OpenCode).',
    'Scopes:',
    '- "shared": general engineering, DevOps, servers, browsers, APIs, databases, or reusable workflows useful across agents.',
    '- "hermes": tightly coupled to Hermes Agent internals (hermes CLI, gateway, profile/config).',
    '- "agy": tightly coupled to Antigravity IDE/CLI (.gemini/config, agy plugins).',
    '- "codex": tightly coupled to OpenAI Codex CLI internals (.codex).',
    '- "claude": tightly coupled to Claude Code CLI internals (.claude).',
    '- "cursor": tightly coupled to Cursor IDE/agent internals (.cursor).',
    '- "opencode": tightly coupled to OpenCode internals (.config/opencode).',
    'Respond ONLY with valid compact JSON: {"scope":"shared|hermes|agy|codex|claude|cursor|opencode","confidence":0.0-1.0,"reason":"brief reason"}.',
    '',
    `Skill Name: ${skill.name}`,
    `Relative Path: ${skill.relativePath}`,
    `Source Root: ${skill.sourceRoot}`,
    `Content Preview:\n${skill.bodyPreview || skill.description || '(empty)'}`,
  ].join('\n')

  try {
    const response = await host.models.respond({
      model: catalogModel,
      input: prompt,
      temperature: 0,
      max_output_tokens: 200,
    })
    const text = extractResponseText(response)
    const parsed = parseLlmJson(text)
    if (!parsed) {
      log?.warn?.(`skill-router LLM classifier returned unparseable output for ${skill.name}`)
      return null
    }
    if (cacheKey) {
      state.llmCache[cacheKey] = {
        scope: parsed.scope,
        confidence: parsed.confidence,
        reason: parsed.reason,
        cachedAt: Date.now(),
      }
    }
    return { ...parsed, fromCache: false }
  } catch (error) {
    log?.warn?.(`skill-router LLM classification failed for ${skill.name}: ${error?.message || error}`)
    return null
  }
}

export async function classifySkill(skill, { config, state, host, log, isBaselinePass, reclassify }) {
  const existing = state.overrides[skill.name]

  // Tier 1a: Explicit manual override always wins
  if (existing && existing.source === 'manual') {
    return {
      scope: existing.scope,
      source: 'manual',
      confidence: 1,
      reason: existing.reason || '手动指定作用域',
      needsReview: false,
      isNew: false,
    }
  }

  // Tier 1b: Explicit frontmatter scope in SKILL.md
  if (skill.declaredScope) {
    return {
      scope: skill.declaredScope,
      source: 'frontmatter',
      confidence: 1,
      reason: `SKILL.md frontmatter 显式声明 scope: ${skill.declaredScope}`,
      needsReview: false,
      isNew: !existing,
    }
  }

  // Existing persisted baseline/auto classification:
  // Always protect baseline skills from bulk reclassify so legacy Hermes skills are never mass-sent to LLM
  if (existing && (existing.source === 'baseline' || !reclassify)) {
    return {
      scope: existing.scope,
      source: existing.source,
      confidence: typeof existing.confidence === 'number' ? existing.confidence : 1,
      reason: existing.reason || '沿用已保存分类',
      needsReview: false,
      isNew: false,
    }
  }

  // Official Hermes / Studio bundled skills stay Hermes-only by default (never sent to LLM or review queue)
  if (skill.bundled && !isBaselinePass) {
    return {
      scope: 'hermes',
      source: 'baseline',
      confidence: 1,
      reason: 'Hermes / Studio 官方内置技能，默认保持仅 Hermes 可见',
      needsReview: false,
      isNew: false,
    }
  }

  // Baseline snapshot pass for pre-existing skills on first initialization
  if (isBaselinePass) {
    const baseline = inferBaselineScope(skill)
    return {
      scope: baseline.scope,
      source: 'baseline',
      confidence: 1,
      reason: baseline.reason,
      needsReview: false,
      isNew: false,
    }
  }

  // Tier 2: Deterministic local rules
  for (const rule of config.rules || []) {
    if (matchRule(rule, skill)) {
      const needsReview = config.autoMode === 'review_all'
      return {
        scope: rule.scope,
        source: 'rule',
        confidence: 0.95,
        reason: `命中规则 ${rule.id}${rule.note ? `（${rule.note}）` : ''}`,
        needsReview,
        isNew: true,
      }
    }
  }

  // Tier 3: Optional Studio LLM classifier
  const llm = await classifyWithLlm(skill, config, state, host, log)
  if (llm) {
    const needsReview = config.autoMode === 'review_all' || llm.confidence < config.confidenceThreshold
    return {
      scope: llm.scope,
      source: 'llm',
      confidence: llm.confidence,
      reason: `模型分类${llm.fromCache ? '（缓存）' : ''}：${llm.reason}`,
      needsReview,
      isNew: true,
    }
  }

  // Fallback: default suggestion based on where it was created, queued for human review
  const fallbackScope = CODING_AGENT_KEYS.includes(skill.sourceRoot)
    ? skill.sourceRoot
    : skill.sourceRoot === 'agents'
      ? 'shared'
      : 'hermes'
  return {
    scope: fallbackScope,
    source: 'unclassified',
    confidence: 0.5,
    reason: 'No local rule matched and no high-confidence model classification; pending review',
    needsReview: true,
    isNew: true,
  }
}

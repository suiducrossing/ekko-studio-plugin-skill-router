import { lstat, mkdir, readlink, realpath, symlink, unlink } from 'node:fs/promises'
import { dirname, isAbsolute, join, resolve } from 'node:path'
import { AGENT_META, CODING_AGENT_KEYS, inferHermesProfileFromPath } from './paths.mjs'

const SYMLINK_TYPE = process.platform === 'win32' ? 'junction' : undefined
const ALL_LINK_ROOTS = ['hermes', 'agents', ...CODING_AGENT_KEYS]

async function inspectSlot(linkPath, expectedTarget) {
  let info
  try {
    info = await lstat(linkPath)
  } catch {
    return { exists: false, isSymlink: false, isPhysical: false, broken: false, matchesTarget: false, target: '' }
  }

  if (!info.isSymbolicLink()) {
    const resolvedSelf = await realpath(linkPath).catch(() => resolve(linkPath))
    return {
      exists: true,
      isSymlink: false,
      isPhysical: true,
      broken: false,
      matchesTarget: Boolean(expectedTarget && resolvedSelf === resolve(expectedTarget)),
      target: resolvedSelf,
    }
  }

  const raw = await readlink(linkPath)
  const rawResolved = isAbsolute(raw) ? resolve(raw) : resolve(dirname(linkPath), raw)
  try {
    const real = await realpath(linkPath)
    return {
      exists: true,
      isSymlink: true,
      isPhysical: false,
      broken: false,
      matchesTarget: Boolean(expectedTarget && real === resolve(expectedTarget)),
      target: real,
    }
  } catch {
    return {
      exists: true,
      isSymlink: true,
      isPhysical: false,
      broken: true,
      matchesTarget: false,
      target: rawResolved,
    }
  }
}

function desiredRootsForSkill(skill, scope, activeAgents, options = {}) {
  const allTargets = ['agents', ...CODING_AGENT_KEYS]
  if (!skill.sourcePath || scope === 'ignore') {
    return { want: new Set(), drop: new Set(allTargets) }
  }
  if (scope === 'shared') {
    const want = new Set(['agents'])
    const currentProfile = options.profile || 'default'
    const ownerProfile = inferHermesProfileFromPath(skill.sourcePath, options.home)
    // Only link external shared skills back into Hermes if they don't already belong to another Hermes profile
    if (skill.sourceRoot !== 'hermes' && (!ownerProfile || ownerProfile === currentProfile)) {
      want.add('hermes')
    }
    const drop = new Set()
    for (const key of CODING_AGENT_KEYS) {
      const readsShared = AGENT_META[key]?.readsSharedAgents !== false
      if (!readsShared && activeAgents.includes(key)) {
        // Agents like Claude Code do not read ~/.agents/skills, so link directly when enabled
        want.add(key)
      } else if (readsShared) {
        // Agents that natively read ~/.agents/skills should not keep duplicate per-agent links
        drop.add(key)
      }
    }
    return { want, drop }
  }
  if (CODING_AGENT_KEYS.includes(scope)) {
    const want = new Set([scope])
    const drop = new Set(allTargets.filter(k => k !== scope))
    return { want, drop }
  }
  // hermes
  return { want: new Set(), drop: new Set(allTargets) }
}

export async function planSkillActions(skill, decision, roots, managedSet, activeAgents = ['hermes', 'agy', 'codex'], options = {}) {
  const actions = []
  if (decision.needsReview) return actions
  if (!skill.sourcePath) return actions

  const expectedTarget = resolve(skill.sourcePath)
  const { want, drop } = desiredRootsForSkill(skill, decision.scope, activeAgents, options)
  const currentProfile = options.profile || 'default'

  for (const rootKey of want) {
    if (!roots[rootKey]) continue
    // Only skip if the skill's OWN canonical physical directory already lives inside this root
    const existingSelfPhysical = skill.entriesByRoot[rootKey]?.some(
      e => e.kind === 'physical' && resolve(e.targetPath) === expectedTarget,
    )
    if (existingSelfPhysical) continue

    const linkPath = join(roots[rootKey], skill.name)
    const slot = await inspectSlot(linkPath, expectedTarget)

    if (!slot.exists) {
      actions.push({
        op: 'create_symlink',
        skillName: skill.name,
        linkPath,
        targetPath: expectedTarget,
        reason: `按作用域 ${decision.scope} 创建 ${rootKey} 端软链`,
      })
    } else if (slot.matchesTarget) {
      // Already pointing to the right target
    } else if (slot.isSymlink && (slot.broken || (managedSet.has(linkPath) && options.forceOverwrite === true))) {
      actions.push({
        op: 'repair_symlink',
        skillName: skill.name,
        linkPath,
        targetPath: expectedTarget,
        reason: slot.broken ? `修复断链并指向 ${expectedTarget}` : `按确认接管受管软链并指向 ${expectedTarget}`,
      })
    } else {
      const ownerProfile = slot.isSymlink ? inferHermesProfileFromPath(slot.target, options.home) : ''
      const crossProfileHint = ownerProfile && ownerProfile !== currentProfile
        ? `目标共享软链已被 Hermes Profile "${ownerProfile}" 占用（${slot.target}），为防跨 Profile 静默覆盖已跳过；如需切换来源请显式确认接管`
        : `目标路径存在指向 ${slot.target} 的外部软链，跳过`
      actions.push({
        op: 'skip_conflict',
        skillName: skill.name,
        linkPath,
        targetPath: expectedTarget,
        reason: slot.isPhysical
          ? `目标路径存在非托管物理目录，跳过以防数据丢失`
          : crossProfileHint,
      })
    }
  }

  for (const rootKey of drop) {
    if (!roots[rootKey]) continue
    const linkPath = join(roots[rootKey], skill.name)
    const slot = await inspectSlot(linkPath, expectedTarget)
    if (!slot.exists) continue
    if (slot.isPhysical) {
      // Never delete a physical directory automatically
      if (decision.scope !== 'hermes' || rootKey !== 'hermes') {
        // Only flag conflict if this physical directory is not the skill's own canonical source
        if (!slot.matchesTarget) {
          actions.push({
            op: 'skip_conflict',
            skillName: skill.name,
            linkPath,
            targetPath: '',
            reason: `${rootKey} 端存在独立物理目录，未自动删除`,
          })
        }
      }
      continue
    }

    // Never remove a healthy symlink belonging to another Hermes profile or external source
    const canSafelyRemove =
      slot.matchesTarget ||
      (slot.broken && (managedSet.has(linkPath) || decision.source === 'baseline' || decision.scope === 'shared'))

    if (canSafelyRemove) {
      actions.push({
        op: 'remove_symlink',
        skillName: skill.name,
        linkPath,
        targetPath: '',
        reason: slot.broken
          ? `清理 ${rootKey} 端失效断链（已由 ${decision.scope} 路径接管）`
          : decision.scope === 'shared' && rootKey === 'agy'
            ? `已迁移至 ~/.agents/skills 共享，移除 AGY 重复软链`
            : `按作用域 ${decision.scope} 移除多余软链`,
      })
    }
  }

  return actions
}

export async function applyPlannedActions(actions, managedSet) {
  let appliedCount = 0
  const errors = []

  for (const action of actions) {
    if (action.op === 'skip_conflict') continue
    try {
      if (action.op === 'create_symlink') {
        await mkdir(dirname(action.linkPath), { recursive: true })
        await symlink(action.targetPath, action.linkPath, SYMLINK_TYPE)
        managedSet.add(action.linkPath)
        appliedCount += 1
      } else if (action.op === 'repair_symlink') {
        await unlink(action.linkPath)
        await mkdir(dirname(action.linkPath), { recursive: true })
        await symlink(action.targetPath, action.linkPath, SYMLINK_TYPE)
        managedSet.add(action.linkPath)
        appliedCount += 1
      } else if (action.op === 'remove_symlink') {
        const info = await lstat(action.linkPath)
        if (!info.isSymbolicLink()) {
          errors.push(`Refused to unlink non-symlink: ${action.linkPath}`)
          continue
        }
        await unlink(action.linkPath)
        managedSet.delete(action.linkPath)
        appliedCount += 1
      }
    } catch (error) {
      errors.push(`${action.op} ${action.linkPath}: ${error?.message || error}`)
    }
  }

  return { appliedCount, errors }
}

export async function computeSkillLinkState(skill) {
  const result = Object.fromEntries(ALL_LINK_ROOTS.map(k => [k, 'none']))
  const expectedTarget = skill.sourcePath ? resolve(skill.sourcePath) : ''

  for (const rootKey of ALL_LINK_ROOTS) {
    const entries = skill.entriesByRoot[rootKey] || []
    if (entries.length === 0) {
      result[rootKey] = 'none'
      continue
    }
    if (entries.some(e => e.kind === 'physical')) {
      result[rootKey] = 'physical'
      continue
    }
    if (entries.some(e => e.kind === 'broken_symlink')) {
      result[rootKey] = 'symlink_broken'
      continue
    }
    const matching = entries.some(e => e.kind === 'symlink' && expectedTarget && resolve(e.targetPath) === expectedTarget)
    result[rootKey] = matching ? 'symlink_ok' : 'symlink_other'
  }

  return result
}

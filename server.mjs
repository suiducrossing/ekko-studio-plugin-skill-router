import { readFileSync } from 'node:fs'
import { assertContracts, registerRpc, validateModel } from './sdk/harness/contracts.mjs'
import { createSkillRouterEngine } from './lib/engine.mjs'
import { normalizeProfileName, normalizeScope } from './lib/paths.mjs'

export const contract = assertContracts(
  JSON.parse(readFileSync(new URL('./contracts/plugin.json', import.meta.url), 'utf8')),
)

function makeEmitter(run) {
  if (!run?.messages?.emit) return null
  return (type, data) => {
    try {
      run.messages.emit(type, data, { audience: 'plugin' })
    } catch {
      // Ignore if caller run context has already completed
    }
  }
}

export function createRuntime(ctx, options = {}) {
  const engine = createSkillRouterEngine({
    contract,
    stateStore: ctx.state.plugin,
    roots: options.roots || null,
    rootsForProfile: options.rootsForProfile || null,
    home: options.home,
    log: ctx.log,
  })

  const profileOf = (run, event) => normalizeProfileName(run?.identity?.profile || event?.profile || event?.identity?.profile || 'default')

  const disposers = []
  const track = dispose => {
    if (typeof dispose === 'function') {
      disposers.push(dispose)
      ctx.lifecycle?.add?.(dispose)
    }
  }

  // --- RPC handlers (all contract-validated) ---
  track(registerRpc(ctx, contract, 'get-dashboard', async (_input, run) => engine.getDashboard({ profile: profileOf(run) })))

  track(
    registerRpc(ctx, contract, 'save-config', async (input, run) => {
      await engine.saveConfig(input)
      const emit = makeEmitter(run)
      if (emit) {
        emit(
          'skills.updated',
          validateModel(contract, 'statusEvent', {
            reason: 'config',
            timestamp: Date.now(),
            pendingCount: 0,
            driftCount: 0,
            brokenCount: 0,
          }),
        )
      }
      return { ok: true }
    }),
  )

  track(
    registerRpc(ctx, contract, 'scan-preview', async (input, run) =>
      engine.reconcile({ ...(input || {}), dryRun: true }, { host: run?.host || ctx.host, trigger: 'rpc-preview', profile: profileOf(run) }),
    ),
  )

  track(
    registerRpc(ctx, contract, 'reconcile-now', async (input, run) =>
      engine.reconcile(input || {}, {
        host: run?.host || ctx.host,
        trigger: 'rpc-reconcile',
        emit: makeEmitter(run),
        profile: profileOf(run),
      }),
    ),
  )

  track(
    registerRpc(ctx, contract, 'set-scope', async (input, run) =>
      engine.setScope(input, { trigger: 'rpc-set-scope', emit: makeEmitter(run), profile: profileOf(run) }),
    ),
  )

  track(
    registerRpc(ctx, contract, 'batch-set-scope', async (input, run) =>
      engine.batchSetScope(input, { trigger: 'rpc-batch-set-scope', emit: makeEmitter(run), profile: profileOf(run) }),
    ),
  )

  track(
    registerRpc(ctx, contract, 'approve-pending', async (input, run) =>
      engine.approvePending(input, { emit: makeEmitter(run), profile: profileOf(run) }),
    ),
  )

  // --- Cross-Agent MCP Tools ---
  if (ctx.extensions?.tools?.register) {
    track(
      ctx.extensions.tools.register({
        name: 'list',
        description: 'List discovered skills, their effective scopes (shared/hermes/agy/codex/claude/cursor/opencode/ignore), and sync health for the current Studio profile.',
        readOnly: true,
        inputSchema: contract.models.toolListInput,
        async execute(input, run) {
          const data = await engine.listSkills(input || {}, { profile: profileOf(run) })
          const lines = data.skills.slice(0, 40).map(s => `- ${s.name} [${s.effectiveScope}/${s.status}] (${s.classificationSource})`)
          const suffix = data.total > 40 ? `\n...and ${data.total - 40} more` : ''
          return {
            ok: true,
            content: `Profile: ${data.profile} | Initialized: ${data.initialized}. Matched ${data.total} skills.\n${lines.join('\n')}${suffix}`,
            data,
          }
        },
      }),
    )

    track(
      ctx.extensions.tools.register({
        name: 'scan',
        description: 'Run a read-only dry-run scan of all skill roots for the current profile and preview planned symlink changes without touching disk.',
        readOnly: true,
        inputSchema: contract.models.reconcileInput,
        async execute(input, run) {
          const report = await engine.reconcile(
            { ...(input || {}), dryRun: true },
            { host: run?.host || ctx.host, trigger: 'tool-scan', profile: profileOf(run) },
          )
          return {
            ok: true,
            content: `Dry-run (${profileOf(run)}) scanned ${report.scannedCount} skills: ${report.actions.length} planned actions, ${report.pendingCount} pending review, ${report.brokenCount} broken, ${report.conflictCount} conflicts.`,
            data: report,
          }
        },
      }),
    )

    track(
      ctx.extensions.tools.register({
        name: 'set_scope',
        description: 'Assign a skill to shared, hermes, agy, codex, claude, cursor, opencode, or ignore, and optionally synchronize its symlinks immediately.',
        readOnly: false,
        inputSchema: contract.models.setScopeInput,
        async execute(input, run) {
          const report = await engine.setScope(input, { trigger: 'tool-set-scope', emit: makeEmitter(run), profile: profileOf(run) })
          return {
            ok: report.errors.length === 0,
            content: `Updated ${input.name} -> ${input.scope} (${profileOf(run)}); applied ${report.appliedCount} symlink changes.${report.errors.length ? ` Errors: ${report.errors.join('; ')}` : ''}`,
            data: report,
          }
        },
      }),
    )

    track(
      ctx.extensions.tools.register({
        name: 'reconcile',
        description: 'Classify newly created skills and synchronize symlinks across Hermes and coding agents for the current profile. Set initializeBaseline=true on first-time migration.',
        readOnly: false,
        inputSchema: contract.models.reconcileInput,
        async execute(input, run) {
          const report = await engine.reconcile(input || {}, {
            host: run?.host || ctx.host,
            trigger: 'tool-reconcile',
            emit: makeEmitter(run),
            profile: profileOf(run),
          })
          return {
            ok: report.errors.length === 0,
            content: `${report.dryRun ? '[Dry-Run] ' : ''}[${profileOf(run)}] Scanned ${report.scannedCount} skills, applied ${report.appliedCount} changes, pending ${report.pendingCount}, broken ${report.brokenCount}, conflicts ${report.conflictCount}.`,
            data: report,
          }
        },
      }),
    )
  }

  // --- Chat Commands (/skill-router:status | sync | set) ---
  if (ctx.extensions?.commands?.register) {
    track(
      ctx.extensions.commands.register({
        name: 'status',
        description: 'Show Skill Router summary for the current Studio profile.',
        async execute(rawArgs, run) {
          validateModel(contract, 'commandArgs', String(rawArgs || ''))
          const snap = await engine.getDashboard({ profile: profileOf(run) })
          const s = snap.summary
          return validateModel(contract, 'commandResult', {
            ok: true,
            message: [
              `Skill Router [${snap.profile}] (${snap.initialized ? '已初始化' : '未初始化基线'})`,
              `总计 ${s.total} | 共享 ${s.shared} | Hermes ${s.hermes} | AGY ${s.agy} | Codex ${s.codex}`,
              `待同步 ${s.drift} | 待审核 ${s.pending} | 断链 ${s.broken} | 冲突 ${s.conflict}`,
            ].join('\n'),
          })
        },
      }),
    )

    track(
      ctx.extensions.commands.register({
        name: 'sync',
        description: 'Synchronize skills (/skill-router:sync [dry-run|init]).',
        async execute(rawArgs, run) {
          const args = validateModel(contract, 'commandArgs', String(rawArgs || '')).trim().toLowerCase()
          const dryRun = args.includes('dry') || args.includes('preview')
          const initializeBaseline = args.includes('init')
          const report = await engine.reconcile(
            { dryRun, initializeBaseline },
            { host: run?.host || ctx.host, trigger: 'command-sync', emit: makeEmitter(run), profile: profileOf(run) },
          )
          return validateModel(contract, 'commandResult', {
            ok: report.errors.length === 0,
            message: `${report.dryRun ? '[预览] ' : '[已同步] '}[${profileOf(run)}] 扫描 ${report.scannedCount} 个技能，计划 ${report.actions.length} 项，实际执行 ${report.appliedCount} 项，待审核 ${report.pendingCount} 项。`,
          })
        },
      }),
    )

    track(
      ctx.extensions.commands.register({
        name: 'set',
        description: 'Set a skill scope (/skill-router:set <name> <shared|hermes|agy|codex|claude|cursor|opencode|ignore>).',
        async execute(rawArgs, run) {
          const args = validateModel(contract, 'commandArgs', String(rawArgs || '')).trim()
          const [name, rawScope] = args.split(/\s+/)
          const scope = normalizeScope(rawScope)
          if (!name || !scope) {
            return validateModel(contract, 'commandResult', {
              ok: false,
              message: 'Usage: /skill-router:set <skillName> <shared|hermes|agy|codex|claude|cursor|opencode|ignore>',
            })
          }
          const report = await engine.setScope(
            { name, scope, applyNow: true },
            { trigger: 'command-set', emit: makeEmitter(run), profile: profileOf(run) },
          )
          return validateModel(contract, 'commandResult', {
            ok: report.errors.length === 0,
            message: report.errors.length
              ? `设置失败：${report.errors.join('; ')}`
              : `已将 ${name} (${profileOf(run)}) 设为 ${scope}，执行 ${report.appliedCount} 项软链变更。`,
          })
        },
      }),
    )
  }

  // --- Workflow / Scheduler Action ---
  if (ctx.extensions?.actions?.register) {
    track(
      ctx.extensions.actions.register({
        name: 'reconcile',
        description: 'Periodic or workflow-triggered skill classification and symlink reconciliation.',
        inputSchema: contract.models.reconcileInput,
        async execute(input, run) {
          return engine.reconcile(input || {}, {
            host: run?.host || ctx.host,
            trigger: 'scheduler',
            emit: makeEmitter(run),
            profile: profileOf(run),
          })
        },
      }),
    )
  }

  if (ctx.scheduler?.every && !options.disableScheduler) {
    const intervalMs = (options.intervalMinutes || 10) * 60 * 1000
    track(ctx.scheduler.every('periodic-reconcile', intervalMs, 'reconcile', { dryRun: false }))
  }

  // --- Non-blocking debounced chat.run.completed observer ---
  if (ctx.events?.on && !options.disableEvents) {
    const seenEventIds = new Set()
    let debounceTimer = null

    const clearTimer = () => {
      if (debounceTimer) {
        clearTimeout(debounceTimer)
        debounceTimer = null
      }
    }
    track(clearTimer)

    track(
      ctx.events.on('chat.run.completed', (event, run) => {
        if (event?.id) {
          if (seenEventIds.has(event.id)) return
          seenEventIds.add(event.id)
          if (seenEventIds.size > 500) {
            const first = seenEventIds.values().next().value
            seenEventIds.delete(first)
          }
        }
        const eventProfile = profileOf(run, event)
        clearTimer()
        // Never use the expired event RunContext inside an async timer; use plugin-level ctx.host safely.
        debounceTimer = setTimeout(() => {
          debounceTimer = null
          if (ctx.signal?.aborted) return
          engine
            .loadConfig()
            .then(() =>
              engine.reconcile({ dryRun: false }, { host: ctx.host, trigger: 'event-chat-run', profile: eventProfile }),
            )
            .catch(err => ctx.log?.warn?.(`skill-router background reconcile skipped: ${err?.message || err}`))
        }, options.debounceMs || 3000)
      }),
    )
  }

  return {
    engine,
    dispose() {
      for (const fn of disposers.splice(0)) {
        try {
          fn()
        } catch {
          // Best-effort cleanup
        }
      }
    },
  }
}

/** @param {import('@ekko-studio/plugin-sdk').PluginContext} ctx */
export function apply(ctx) {
  const runtime = createRuntime(ctx)
  return () => runtime.dispose()
}

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { lstat, mkdir, mkdtemp, readlink, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { createRuntime } from '../server.mjs'

async function createSkill(dirPath, content = '---\nname: sample\ndescription: sample skill\n---\n# Sample\n') {
  await mkdir(dirPath, { recursive: true })
  await writeFile(join(dirPath, 'SKILL.md'), content, 'utf8')
}

async function exists(p) {
  try {
    await lstat(p)
    return true
  } catch {
    return false
  }
}

async function setupFixture({ mockModelRespond = null, withClaude = false } = {}) {
  const base = await mkdtemp(join(tmpdir(), 'skill-router-test-'))
  const roots = {
    hermes: join(base, '.hermes', 'skills'),
    agents: join(base, '.agents', 'skills'),
    agy: join(base, '.gemini', 'config', 'skills'),
    codex: join(base, '.codex', 'skills'),
    claude: join(base, '.claude', 'skills'),
    cursor: join(base, '.cursor', 'skills'),
    opencode: join(base, '.config', 'opencode', 'skills'),
  }
  const externalDir = join(base, 'external', 'browser-helper')
  await mkdir(roots.hermes, { recursive: true })
  await mkdir(roots.agy, { recursive: true })
  await mkdir(roots.codex, { recursive: true })
  if (withClaude) await mkdir(roots.claude, { recursive: true })

  await createSkill(join(roots.hermes, 'legacy-hermes-tool'), '---\nname: legacy-hermes-tool\ndescription: Legacy Hermes skill\n---\n')
  await createSkill(join(roots.hermes, 'devops', 'server-ops'), '---\nname: server-ops\ndescription: Server ops guide\n---\n')
  await symlink(join(roots.hermes, 'devops', 'server-ops'), join(roots.agy, 'server-ops'))
  await createSkill(join(roots.hermes, 'theme-helper-agy'), '---\nname: theme-helper-agy\ndescription: AGY-only tool\n---\n')
  await symlink(join(roots.hermes, 'theme-helper-agy'), join(roots.agy, 'theme-helper-agy'))
  await createSkill(join(roots.hermes, 'migration-checklist'), '---\nname: migration-checklist\ndescription: Migration checklist\n---\n')
  await symlink(join(base, 'missing-profile', 'migration-checklist'), join(roots.agy, 'migration-checklist'))
  await createSkill(externalDir, '---\nname: browser-helper\ndescription: Browser automation\n---\n')
  await symlink(externalDir, join(roots.agy, 'browser-helper'))

  const rpc = new Map()
  const tools = new Map()
  const commands = new Map()
  const actions = new Map()
  const emitted = []
  const store = new Map()

  const host = {
    models: {
      async list() {
        return { data: [{ id: 'custom/fast-text', provider: 'custom', model: 'fast-text' }] }
      },
      async respond(payload) {
        if (!mockModelRespond) throw new Error('mockModelRespond not configured')
        return mockModelRespond(payload)
      },
    },
  }

  const ctx = {
    signal: new AbortController().signal,
    log: { info() {}, warn() {}, error() {} },
    host,
    lifecycle: { add() {} },
    state: {
      plugin: {
        async get(key) { return store.get(key) },
        async set(key, value) { store.set(key, structuredClone(value)) },
        async delete(key) { store.delete(key) },
      },
    },
    extensions: {
      rpc: { register(name, fn) { rpc.set(name, fn); return () => rpc.delete(name) } },
      tools: { register(def) { tools.set(def.name, def); return () => tools.delete(def.name) } },
      commands: { register(def) { commands.set(def.name, def); return () => commands.delete(def.name) } },
      actions: { register(def) { actions.set(def.name, def); return () => actions.delete(def.name) } },
    },
  }

  const runtime = createRuntime(ctx, { roots, home: base, disableEvents: true, disableScheduler: true })

  const mkRunCtx = (profile = 'default') => ({
    identity: { userId: 1, profile },
    host,
    messages: {
      notify() {},
      emit(type, data, opts) { emitted.push({ type, data, opts }) },
    },
  })

  return {
    base,
    roots,
    externalDir,
    callRpc: (name, input = null, profile = 'default') => rpc.get(name)(input, mkRunCtx(profile)),
    callTool: (name, input = {}, profile = 'default') => tools.get(name).execute(input, mkRunCtx(profile)),
    callCommand: (name, args = '', profile = 'default') => commands.get(name).execute(args, mkRunCtx(profile)),
    cleanup: async () => {
      runtime.dispose()
      await rm(base, { recursive: true, force: true })
    },
  }
}

test('protects baseline until explicitly initialized, migrates shared skills, and repairs broken links', async () => {
  const fx = await setupFixture({ withClaude: true })
  try {
    const gated = await fx.callRpc('reconcile-now', { dryRun: false })
    assert.equal(gated.dryRun, true)
    assert.equal(gated.initializedBaseline, false)
    assert.equal(gated.appliedCount, 0)

    const initReport = await fx.callRpc('reconcile-now', { dryRun: false, initializeBaseline: true })
    assert.equal(initReport.dryRun, false)
    assert.equal(initReport.initializedBaseline, true)
    assert.equal(initReport.errors.length, 0)

    // Shared skills link to ~/.agents/skills AND ~/.claude/skills (since Claude Code is detected)
    assert.equal(resolve(await readlink(join(fx.roots.agents, 'server-ops'))), resolve(join(fx.roots.hermes, 'devops', 'server-ops')))
    assert.equal(resolve(await readlink(join(fx.roots.claude, 'server-ops'))), resolve(join(fx.roots.hermes, 'devops', 'server-ops')))
    assert.equal(await exists(join(fx.roots.agy, 'server-ops')), false)

    // Broken symlink cleaned & migrated
    assert.equal(resolve(await readlink(join(fx.roots.agents, 'migration-checklist'))), resolve(join(fx.roots.hermes, 'migration-checklist')))
    assert.equal(await exists(join(fx.roots.agy, 'migration-checklist')), false)

    // External skill linked into ~/.agents/skills and ~/.hermes/skills
    assert.equal(resolve(await readlink(join(fx.roots.agents, 'browser-helper'))), resolve(fx.externalDir))
    assert.equal(resolve(await readlink(join(fx.roots.hermes, 'browser-helper'))), resolve(fx.externalDir))

    // AGY-only & legacy Hermes protected
    assert.equal(await exists(join(fx.roots.agy, 'theme-helper-agy')), true)
    assert.equal(await exists(join(fx.roots.agents, 'legacy-hermes-tool')), false)

    // Batch update works cleanly
    const batchRes = await fx.callRpc('batch-set-scope', { names: ['legacy-hermes-tool', 'theme-helper-agy'], scope: 'shared' })
    assert.equal(batchRes.errors.length, 0)
    assert.equal(await exists(join(fx.roots.agents, 'legacy-hermes-tool')), true)
    assert.equal(await exists(join(fx.roots.agents, 'theme-helper-agy')), true)

    const second = await fx.callRpc('scan-preview', {})
    assert.equal(second.actions.length, 0)
  } finally {
    await fx.cleanup()
  }
})

test('classifies newly added skills via frontmatter, deterministic rules, LLM with cache, and pending queue', async () => {
  let llmCalls = 0
  const fx = await setupFixture({
    mockModelRespond: async ({ input }) => {
      llmCalls += 1
      if (input.includes('ambiguous-helper')) {
        return { output: [{ content: [{ type: 'output_text', text: '{"scope":"shared","confidence":0.62,"reason":"Uncertain"}' }] }] }
      }
      return { output: [{ content: [{ type: 'output_text', text: '{"scope":"shared","confidence":0.93,"reason":"Reusable DB diagnostics"}' }] }] }
    },
  })

  try {
    await fx.callRpc('reconcile-now', { dryRun: false, initializeBaseline: true })
    const dash = await fx.callRpc('get-dashboard', null)
    await fx.callRpc('save-config', {
      ...dash.config,
      enableLlm: true,
      confidenceThreshold: 0.85,
      classifierModel: { provider: 'custom', model: 'fast-text' },
    })

    await createSkill(join(fx.roots.hermes, 'my-explicit'), '---\nname: my-explicit\nscope: codex\ndescription: explicit\n---\n')
    await createSkill(join(fx.roots.hermes, 'devops', 'k8s-ops'), '---\nname: k8s-ops\ndescription: k8s ops\n---\n')
    await createSkill(join(fx.roots.hermes, 'pg-debugger'), '---\nname: pg-debugger\ndescription: PostgreSQL diagnostics\n---\n')
    await createSkill(join(fx.roots.hermes, 'ambiguous-helper'), '---\nname: ambiguous-helper\ndescription: Misc helper\n---\n')

    const report = await fx.callRpc('reconcile-now', { dryRun: false })
    assert.equal(llmCalls, 2)
    assert.equal(report.pendingCount, 1)

    assert.equal(await exists(join(fx.roots.codex, 'my-explicit')), true)
    assert.equal(await exists(join(fx.roots.agents, 'k8s-ops')), true)
    assert.equal(await exists(join(fx.roots.agents, 'pg-debugger')), true)
    assert.equal(await exists(join(fx.roots.agents, 'ambiguous-helper')), false)

    await fx.callRpc('reconcile-now', { dryRun: true, reclassify: true })
    assert.equal(llmCalls, 2)

    const approved = await fx.callRpc('approve-pending', { name: 'ambiguous-helper', scope: 'shared' })
    assert.equal(approved.appliedCount, 1)
    assert.equal(await exists(join(fx.roots.agents, 'ambiguous-helper')), true)
  } finally {
    await fx.cleanup()
  }
})

test('never overwrites physical directory conflicts, validates contracts, and excludes official built-ins', async () => {
  let llmCalls = 0
  const fx = await setupFixture({
    mockModelRespond: async () => {
      llmCalls += 1
      return { output: [{ content: [{ type: 'output_text', text: '{"scope":"shared","confidence":0.95,"reason":"mock"}' }] }] }
    },
  })
  try {
    await fx.callRpc('reconcile-now', { dryRun: false, initializeBaseline: true })

    await createSkill(join(fx.roots.hermes, 'conflict-skill'), '---\nname: conflict-skill\nscope: shared\n---\n')
    await createSkill(join(fx.roots.agents, 'conflict-skill'), '---\nname: conflict-skill\ndescription: separate physical copy\n---\n')

    const report = await fx.callRpc('reconcile-now', { dryRun: false })
    assert.equal(report.conflictCount, 1)
    assert.equal((await lstat(join(fx.roots.agents, 'conflict-skill'))).isDirectory(), true)

    await assert.rejects(fx.callRpc('set-scope', { name: 'server-ops', scope: 'invalid-scope' }), /not in enum/)
    await assert.rejects(fx.callRpc('get-dashboard', { extra: 1 }), /expected null/)

    // Official built-in exclusion
    const dash0 = await fx.callRpc('get-dashboard', null)
    await fx.callRpc('save-config', {
      ...dash0.config,
      enableLlm: true,
      classifierModel: { provider: 'custom', model: 'fast-text' },
    })
    await writeFile(join(fx.roots.hermes, '.bundled_manifest'), 'official-manifest-skill:abc123\n', 'utf8')
    await writeFile(join(fx.roots.hermes, '.webui-managed-skills.json'), JSON.stringify({ 'official-webui-skill': { owner: 'hermes-web-ui' } }), 'utf8')
    await createSkill(join(fx.roots.hermes, 'official-manifest-skill'), '---\nname: official-manifest-skill\ndescription: bundled\n---\n')
    await createSkill(join(fx.roots.hermes, 'official-webui-skill'), '---\nname: official-webui-skill\ndescription: webui\n---\n')
    await createSkill(join(fx.roots.hermes, 'official-author-skill'), '---\nname: official-author-skill\nauthor: Hermes Agent\ndescription: official\n---\n')

    const rec = await fx.callRpc('reconcile-now', { dryRun: false })
    assert.equal(llmCalls, 0)
    assert.equal(rec.pendingCount, 0)

    const dash = await fx.callRpc('get-dashboard', null)
    assert.equal(dash.summary.bundledHidden, 3)

    const toolList = await fx.callTool('list', { scope: 'shared' })
    assert.equal(toolList.ok, true)
    assert.ok(toolList.data.total >= 3)

    const cmdStatus = await fx.callCommand('status', '')
    assert.equal(cmdStatus.ok, true)
    assert.match(cmdStatus.message, /Skill Router/)
  } finally {
    await fx.cleanup()
  }
})

test('follows active Studio profile, isolates per-profile state, and guards cross-profile shared collisions', async () => {
  const fx = await setupFixture()
  try {
    // Initialize default profile so server-ops is shared from default
    await fx.callRpc('reconcile-now', { dryRun: false, initializeBaseline: true }, 'default')
    const defaultTarget = resolve(join(fx.roots.hermes, 'devops', 'server-ops'))
    assert.equal(resolve(await readlink(join(fx.roots.agents, 'server-ops'))), defaultTarget)

    // Create a named profile 'study' with a same-named skill 'server-ops' + a study-only skill
    const studyHermesRoot = join(fx.base, '.hermes', 'profiles', 'study', 'skills')
    await createSkill(join(studyHermesRoot, 'server-ops'), '---\nname: server-ops\ndescription: Study copy\n---\n')
    await createSkill(join(studyHermesRoot, 'study-notes'), '---\nname: study-notes\ndescription: Study notes\n---\n')

    // Study dashboard follows study Hermes root and starts uninitialized independently of default
    const studyDash0 = await fx.callRpc('get-dashboard', null, 'study')
    assert.equal(studyDash0.profile, 'study')
    assert.equal(studyDash0.initialized, false)
    assert.equal(resolve(studyDash0.roots.hermes), resolve(studyHermesRoot))

    // Initialize study baseline: study's server-ops stays hermes-only and MUST NOT delete default's shared symlink!
    const studyInit = await fx.callRpc('reconcile-now', { dryRun: false, initializeBaseline: true }, 'study')
    assert.equal(studyInit.initializedBaseline, true)
    assert.equal(resolve(await readlink(join(fx.roots.agents, 'server-ops'))), defaultTarget)

    // Attempting to share study's server-ops without force -> blocked as cross-profile conflict
    const blocked = await fx.callRpc('set-scope', { name: 'server-ops', scope: 'shared', applyNow: true }, 'study')
    assert.equal(blocked.conflictCount, 1)
    assert.equal(resolve(await readlink(join(fx.roots.agents, 'server-ops'))), defaultTarget)
    assert.match(blocked.actions[0].reason, /default/)

    // Explicit force=true takes over the shared symlink cleanly
    const taken = await fx.callRpc('set-scope', { name: 'server-ops', scope: 'shared', applyNow: true, force: true }, 'study')
    assert.equal(taken.conflictCount, 0)
    assert.equal(taken.appliedCount, 1)
    assert.equal(resolve(await readlink(join(fx.roots.agents, 'server-ops'))), resolve(join(studyHermesRoot, 'server-ops')))

    // Study-specific skill can be shared globally without breaking default state
    const studyShare = await fx.callRpc('set-scope', { name: 'study-notes', scope: 'shared', applyNow: true }, 'study')
    assert.equal(studyShare.appliedCount, 1)
    assert.equal(resolve(await readlink(join(fx.roots.agents, 'study-notes'))), resolve(join(studyHermesRoot, 'study-notes')))

    // Default profile does NOT pull study's study-notes into default's ~/.hermes/skills on reconcile
    await fx.callRpc('reconcile-now', { dryRun: false }, 'default')
    assert.equal(await exists(join(fx.roots.hermes, 'study-notes')), false)
  } finally {
    await fx.cleanup()
  }
})

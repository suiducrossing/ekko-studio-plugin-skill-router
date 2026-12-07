const MESSAGES = {
  zh: {
    title: '技能分流 (Skill Router)',
    subtitle: '基于 Hermes Skills 主目录统一分发，自动屏蔽各 Agent 自带的系统内置技能（Hermes 内置 / Codex .system / AGY builtin 等）',
    tabSkills: '技能总览',
    tabPreview: '同步预览',
    tabSettings: '规则与模型',
    tabLogs: '审计日志',
    refresh: '刷新扫描',
    dryRun: 'Dry-Run 预览',
    syncNow: '立即同步',
    initBaseline: '确认初始化并迁移',
    initBannerTitle: '首次运行：存量基线保护已就绪',
    initBannerBody: '当前共检测到 {total} 个技能，计划执行 {actions} 项软链变更（将共用技能统一路由到 ~/.agents/skills 并修复断链，历史 Hermes 技能保持仅 Hermes 可见）。后台自动同步将在你确认初始化后开启。',
    confirmInit: '确认按预览清单执行首次基线迁移吗？（只增删软链，绝不删除物理目录）',
    confirmSync: '确认立即应用当前 {count} 项软链变更吗？',
    statTotal: '技能总数',
    statShared: '跨端共享',
    statHermes: '仅 Hermes',
    statDedicated: '单端专属',
    statPending: '待审核',
    statDrift: '待同步/断链',
    pendingTitle: '待审核新技能队列',
    searchPlaceholder: '搜索技能名称或简介...',
    all: '全部',
    scopeShared: '跨端共享',
    scopeHermes: '仅 Hermes',
    scopeAgy: 'Antigravity',
    scopeCodex: 'Codex',
    scopeClaude: 'Claude Code',
    scopeCursor: 'Cursor',
    scopeOpencode: 'OpenCode',
    scopeIgnore: '忽略',
    statusSynced: '已同步',
    statusDrift: '待同步',
    statusPending: '待审核',
    statusBroken: '断链',
    statusConflict: '冲突',
    colSkill: '名称与来源',
    colScope: '更多',
    colShared: '跨端共享 (~/.agents/skills)',
    legendDirect: '当前作用域',
    legendInherited: '经由共享生效',
    legendHint: '点击图标列复选框即可一键切换',
    showBundled: '显示官方内置',
    bundledBadge: '官方内置',
    batchSelected: '已选 {count} 项',
    batchClear: '取消选择',
    batchUpdated: '已批量更新 {count} 个技能为 {scope}',
    noSkills: '当前筛选条件下没有技能。',
    noActions: '所有技能软链均与期望状态一致，无需变更。',
    noLogs: '暂无审计日志。',
    activeAgentsLabel: '启用的目标 Agent（全不勾选 = 自动探测本机已安装端）',
    autoModeLabel: '新技能自动落地策略',
    autoModeHigh: '高置信度 / 命中规则自动建软链，其余进审核队列（推荐）',
    autoModeReview: '全部新技能先进入待审核队列',
    thresholdLabel: '模型自动应用置信度阈值',
    enableLlmLabel: '未命中本地规则时启用 Studio 模型辅助分类',
    modelLabel: '轻量分类模型',
    modelUnset: '未选择（点击调用 Studio 原生模型选择器）',
    pickModel: '选择模型',
    clearModel: '清除',
    rulesTitle: '本地确定性分流规则（按顺序优先命中，零 Token）',
    addRule: '新增规则',
    saveSettings: '保存配置',
    saved: '配置已保存',
    syncedToast: '同步完成：应用 {applied} 项，待审 {pending} 项',
    previewToast: '预览完成：计划 {actions} 项软链变更（未修改磁盘）',
    scopeUpdated: '已将 {name} 更新为 {scope}',
    delete: '删除',
    loading: '正在扫描本机技能目录...',
    diskState: '磁盘状态',
    profileHint: '当前 Hermes Profile：{profile}（Coding Agent 技能为全 Profile 全局共享，仅 Hermes 技能按 Profile 隔离）',
    takeOverBtn: '确认接管共享源',
    confirmTakeOver: '确认将全局共享软链 ~/.agents/skills/{name} 改指向当前 Profile（{profile}）的副本吗？原 Profile 的共享指向将被替换。',
  },
  en: {
    title: 'Skill Router',
    subtitle: 'Built on Hermes Skills as the single source of truth; automatically excludes each agent\'s built-in/system skills.',
    tabSkills: 'Skills',
    tabPreview: 'Sync Preview',
    tabSettings: 'Rules & Model',
    tabLogs: 'Audit Logs',
    refresh: 'Refresh',
    dryRun: 'Dry-Run',
    syncNow: 'Sync Now',
    initBaseline: 'Confirm & Initialize',
    initBannerTitle: 'First Run: Baseline Protection Ready',
    initBannerBody: 'Detected {total} skills with {actions} planned symlink changes (migrating shared skills to ~/.agents/skills while keeping pre-existing Hermes skills Hermes-only). Background auto-sync activates after initialization.',
    confirmInit: 'Apply the initial baseline migration now? (Only symlinks are modified; physical directories are never deleted.)',
    confirmSync: 'Apply {count} planned symlink changes now?',
    statTotal: 'Total',
    statShared: 'Shared',
    statHermes: 'Hermes Only',
    statDedicated: 'Dedicated',
    statPending: 'Pending',
    statDrift: 'Drift / Broken',
    pendingTitle: 'Pending Review Queue',
    searchPlaceholder: 'Filter skills by name or description...',
    all: 'All',
    scopeShared: 'Shared',
    scopeHermes: 'Hermes',
    scopeAgy: 'Antigravity',
    scopeCodex: 'Codex',
    scopeClaude: 'Claude Code',
    scopeCursor: 'Cursor',
    scopeOpencode: 'OpenCode',
    scopeIgnore: 'Ignore',
    statusSynced: 'Synced',
    statusDrift: 'Drift',
    statusPending: 'Pending',
    statusBroken: 'Broken',
    statusConflict: 'Conflict',
    colSkill: 'Skill & Source',
    colScope: 'More',
    colShared: 'Shared (~/.agents/skills)',
    legendDirect: 'Active scope',
    legendInherited: 'Via Shared',
    legendHint: 'Click any column checkbox to switch immediately',
    showBundled: 'Show Built-in',
    bundledBadge: 'Built-in',
    batchSelected: '{count} selected',
    batchClear: 'Clear',
    batchUpdated: 'Updated {count} skills -> {scope}',
    noSkills: 'No skills match the current filter.',
    noActions: 'Everything is in sync. No symlink changes needed.',
    noLogs: 'No audit logs yet.',
    activeAgentsLabel: 'Active Target Agents (none checked = auto-detect installed)',
    autoModeLabel: 'Auto-Sync Policy for New Skills',
    autoModeHigh: 'Auto-apply rules & high-confidence classifications (Recommended)',
    autoModeReview: 'Send all new skills to review queue',
    thresholdLabel: 'LLM Confidence Threshold',
    enableLlmLabel: 'Use Studio LLM fallback when local rules do not match',
    modelLabel: 'Classifier Model',
    modelUnset: 'Not selected (use Studio model picker)',
    pickModel: 'Select Model',
    clearModel: 'Clear',
    rulesTitle: 'Deterministic Local Rules (Zero Token)',
    addRule: 'Add Rule',
    saveSettings: 'Save Settings',
    saved: 'Settings saved',
    syncedToast: 'Sync completed: {applied} applied, {pending} pending',
    previewToast: 'Preview ready: {actions} planned actions (disk untouched)',
    scopeUpdated: 'Updated {name} -> {scope}',
    delete: 'Delete',
    loading: 'Scanning local skill roots...',
    diskState: 'Disk state',
    profileHint: 'Active Hermes Profile: {profile} (Coding agent skills are shared globally across profiles; only Hermes skills are isolated per profile)',
    takeOverBtn: 'Take Over Shared Link',
    confirmTakeOver: 'Point global ~/.agents/skills/{name} to this profile ({profile}) instead of the current owner?',
  },
}

const ALL_CODING_AGENTS = ['agy', 'codex', 'claude', 'cursor', 'opencode']
const ALL_SCOPES = ['shared', 'hermes', ...ALL_CODING_AGENTS, 'ignore']
const AGENT_ICONS = {
  hermes: { src: '/coding-agents/hermes.png', label: 'Hermes', pathHint: '~/.hermes/skills' },
  agy: { src: '/coding-agents/antigravity.png', label: 'Antigravity', pathHint: '~/.gemini/config/skills' },
  codex: { src: '/coding-agents/codex-openai.png', label: 'Codex', pathHint: '~/.codex/skills', lightBg: true },
  claude: { src: '/coding-agents/claude-code.svg', label: 'Claude Code', pathHint: '~/.claude/skills' },
  cursor: { src: '/coding-agents/cursor-logo.png', label: 'Cursor', pathHint: '~/.cursor/skills' },
  opencode: { src: '/coding-agents/opencode.png', label: 'OpenCode', pathHint: '~/.config/opencode/skills' },
}

function pickMessages(locale) {
  const norm = String(locale || 'en').replaceAll('_', '-').toLowerCase()
  if (norm.startsWith('zh')) return { lang: norm.includes('tw') || norm.includes('hk') ? 'zh-TW' : 'zh', dir: 'ltr', t: MESSAGES.zh }
  return { lang: norm || 'en', dir: norm.startsWith('ar') ? 'rtl' : 'ltr', t: MESSAGES.en }
}

function fmt(tpl, vars = {}) {
  return String(tpl).replace(/\{(\w+)\}/g, (_, k) => (vars[k] !== undefined ? String(vars[k]) : ''))
}

function el(tag, props = {}, children = []) {
  const node = document.createElement(tag)
  for (const [k, v] of Object.entries(props)) {
    if (k === 'className') node.className = v
    else if (k === 'text') node.textContent = v
    else if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2).toLowerCase(), v)
    else if (v !== undefined && v !== null) node.setAttribute(k, String(v))
  }
  for (const child of Array.isArray(children) ? children : [children]) {
    if (child === null || child === undefined) continue
    node.append(typeof child === 'string' ? document.createTextNode(child) : child)
  }
  return node
}

function parseRgbChannels(raw) {
  if (!raw || typeof raw !== 'string') return null
  const trimmed = raw.trim()
  const hex = trimmed.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i)
  if (hex) {
    const h = hex[1]
    if (h.length === 3) return [parseInt(h[0] + h[0], 16), parseInt(h[1] + h[1], 16), parseInt(h[2] + h[2], 16)]
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]
  }
  const nums = trimmed.match(/\d+(\.\d+)?/g)
  if (nums && nums.length >= 3) return [Number(nums[0]), Number(nums[1]), Number(nums[2])]
  return null
}

function syncAccentContrast(root) {
  const styles = getComputedStyle(document.documentElement)
  const rgb =
    parseRgbChannels(styles.getPropertyValue('--accent-primary-rgb')) ||
    parseRgbChannels(styles.getPropertyValue('--accent-primary'))
  if (!rgb) {
    const scheme = styles.getPropertyValue('--studio-color-scheme').trim().toLowerCase()
    root.style.setProperty('--sr-on-accent', scheme === 'dark' ? '#111827' : '#ffffff')
    return
  }
  const [r, g, b] = rgb.map(v => Math.min(255, Math.max(0, v)) / 255)
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b
  root.style.setProperty('--sr-on-accent', luminance > 0.55 ? '#111827' : '#ffffff')
}

function injectStyles(root) {
  const style = document.createElement('style')
  style.textContent = `
    :root, body {
      color-scheme: var(--studio-color-scheme, dark);
      color: var(--text-primary, #f3f4f6);
      background: transparent;
      margin: 0;
    }
    .sr-wrap {
      font-family: var(--font-family, system-ui, -apple-system, sans-serif);
      font-size: var(--font-size-base, 14px);
      line-height: var(--line-height, 1.5);
      color: var(--text-primary, #f3f4f6);
      padding: 16px 20px 36px;
      max-width: 1220px;
      margin: 0 auto;
      display: flex;
      flex-direction: column;
      gap: 12px;
      box-sizing: border-box;
    }
    .sr-wrap *, .sr-wrap *::before, .sr-wrap *::after { box-sizing: border-box; }
    .sr-header { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; }
    .sr-title { margin: 0; font-size: 20px; font-weight: 600; color: var(--text-primary, #f3f4f6); }
    .sr-sub { margin: 4px 0 0; color: var(--text-secondary, #9ca3af); font-size: 12.5px; }
    .sr-actions { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
    .sr-btn {
      padding: 6px 12px;
      border-radius: var(--radius-component, 8px);
      border: var(--border-width, 1px) solid var(--border-color, rgba(255,255,255,0.16));
      background: var(--bg-secondary, rgba(255,255,255,0.06));
      color: var(--text-primary, #f3f4f6);
      cursor: pointer;
      font-size: 13px;
      font-weight: 500;
      transition: filter 0.15s ease, border-color 0.15s ease;
    }
    .sr-btn:hover { border-color: var(--accent-primary, #3b82f6); filter: brightness(1.08); }
    .sr-btn:disabled { opacity: 0.48; cursor: not-allowed; }
    .sr-btn-primary {
      background: var(--accent-primary, #2563eb);
      border-color: var(--accent-primary, #2563eb);
      color: var(--sr-on-accent, #111827);
      font-weight: 600;
    }
    .sr-btn-sm { padding: 3px 9px; font-size: 12px; }
    .sr-card {
      background: var(--theme-card-bg, var(--bg-card, rgba(255,255,255,0.04)));
      border: var(--border-width, 1px) solid var(--theme-card-border, var(--border-color, rgba(255,255,255,0.12)));
      border-radius: var(--radius-component, 10px);
      padding: 13px 15px;
      color: var(--text-primary, #f3f4f6);
    }
    .sr-banner {
      border-left: 4px solid var(--accent-primary, #3b82f6);
      display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 12px;
    }
    .sr-stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(115px, 1fr)); gap: 9px; }
    .sr-stat { padding: 10px 12px; }
    .sr-stat-val { font-size: 20px; font-weight: 700; line-height: 1.2; color: var(--text-primary, #f3f4f6); }
    .sr-stat-lbl { font-size: 12px; color: var(--text-secondary, #9ca3af); margin-top: 2px; }
    .sr-tabs { display: flex; flex-wrap: wrap; gap: 6px; border-bottom: var(--border-width, 1px) solid var(--border-color, rgba(255,255,255,0.12)); padding-bottom: 8px; }
    .sr-tab {
      padding: 6px 12px; border-radius: var(--radius-component, 8px); border: 1px solid transparent;
      background: transparent; color: var(--text-secondary, #9ca3af); cursor: pointer; font-weight: 500; font-size: 13px;
    }
    .sr-tab:hover { color: var(--text-primary, #f3f4f6); }
    .sr-tab.active {
      color: var(--text-primary, #f3f4f6); background: var(--bg-secondary, rgba(255,255,255,0.09));
      border-color: var(--border-color, rgba(255,255,255,0.16));
    }
    .sr-toolbar { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; justify-content: space-between; }
    .sr-chips { display: flex; flex-wrap: wrap; gap: 5px; }
    .sr-chip {
      padding: 4px 9px; border-radius: 999px; font-size: 12px;
      border: var(--border-width, 1px) solid var(--border-color, rgba(255,255,255,0.16));
      background: var(--bg-secondary, rgba(255,255,255,0.04)); color: var(--text-secondary, #cbd5e1); cursor: pointer;
    }
    .sr-chip:hover { color: var(--text-primary, #f3f4f6); border-color: var(--accent-primary, #3b82f6); }
    .sr-chip.active {
      background: var(--accent-primary, #2563eb); color: var(--sr-on-accent, #111827);
      border-color: var(--accent-primary, #2563eb); font-weight: 600;
    }
    .sr-input, .sr-select {
      padding: 5px 9px; border-radius: var(--radius-component, 8px);
      border: var(--border-width, 1px) solid var(--theme-input-border, var(--border-color, rgba(255,255,255,0.18)));
      background: var(--theme-input-bg, var(--bg-input, rgba(255,255,255,0.06)));
      color: var(--text-primary, #f3f4f6); font-size: 13px; min-height: 30px;
    }
    .sr-input::placeholder { color: var(--text-muted, #6b7280); }
    .sr-select option { background: var(--bg-card, #1e1e1e); color: var(--text-primary, #f3f4f6); }
    .sr-table-wrap { overflow-x: auto; margin-top: 8px; }
    .sr-table { width: 100%; border-collapse: collapse; font-size: 13px; color: var(--text-primary, #f3f4f6); }
    .sr-table th, .sr-table td {
      text-align: left; padding: 7px 6px;
      border-bottom: var(--border-width, 1px) solid var(--border-light, var(--border-color, rgba(255,255,255,0.1)));
      vertical-align: middle;
    }
    .sr-table th { font-size: 12px; color: var(--text-secondary, #9ca3af); font-weight: 600; }
    .sr-badge {
      display: inline-block; padding: 1px 6px; border-radius: 5px; font-size: 11px; font-weight: 600;
      border: 1px solid var(--border-color, rgba(255,255,255,0.18)); color: var(--text-secondary, #cbd5e1);
    }
    .sr-badge-ok { background: rgba(34,197,94,0.18); color: var(--success, #4ade80); border-color: rgba(34,197,94,0.42); }
    .sr-badge-warn { background: rgba(245,158,11,0.2); color: var(--warning, #fbbf24); border-color: rgba(245,158,11,0.45); }
    .sr-badge-err { background: rgba(239,68,68,0.2); color: var(--error, #f87171); border-color: rgba(239,68,68,0.45); }
    .sr-mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11.5px; word-break: break-all; }
    .sr-muted { color: var(--text-secondary, #9ca3af); font-size: 12px; }
    .sr-pending-row { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; padding: 8px 0; border-bottom: 1px solid var(--border-light, rgba(255,255,255,0.1)); }
    .sr-form-row { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; margin-bottom: 11px; color: var(--text-primary, #f3f4f6); }
    .sr-rule-row { display: grid; grid-template-columns: auto 1fr 86px 104px 1fr auto; gap: 6px; align-items: center; margin-bottom: 8px; }
    /* Compact CC-Switch style agent matrix */
    .sr-th-sel, .sr-td-sel { width: 28px; text-align: center !important; padding: 6px 2px !important; }
    .sr-th-icon, .sr-td-check { text-align: center !important; width: 42px; min-width: 40px; padding: 6px 2px !important; }
    .sr-agent-head { display: inline-flex; flex-direction: column; align-items: center; gap: 2px; cursor: default; }
    .sr-agent-icon { width: 18px; height: 18px; border-radius: 5px; object-fit: contain; display: block; }
    .sr-agent-icon-lightbg { background: rgba(255,255,255,0.92); padding: 1.5px; border-radius: 5px; }
    .sr-agent-icon-shared {
      width: 18px; height: 18px; border-radius: 5px; display: inline-flex; align-items: center; justify-content: center;
      background: rgba(16,185,129,0.18); color: #34d399; border: 1px solid rgba(16,185,129,0.42);
    }
    .sr-agent-count { font-size: 10.5px; font-weight: 600; color: var(--text-secondary, #9ca3af); line-height: 1; }
    .sr-check-btn {
      position: relative; width: 18px; height: 18px; border-radius: 5px; padding: 0;
      border: 1.5px solid var(--border-color, rgba(255,255,255,0.22));
      background: var(--bg-secondary, rgba(255,255,255,0.03)); color: transparent;
      display: inline-flex; align-items: center; justify-content: center; cursor: pointer;
      transition: transform 0.12s ease, border-color 0.12s ease;
    }
    .sr-check-btn:hover { border-color: #f97316; transform: scale(1.08); }
    .sr-check-btn:disabled { opacity: 0.45; cursor: not-allowed; transform: none; }
    .sr-check-direct { background: #ea580c; border-color: #f97316; color: #ffffff; }
    .sr-check-shared-direct { background: #10b981; border-color: #34d399; color: #052e16; }
    .sr-check-inherited { background: rgba(16,185,129,0.18); border-color: rgba(52,211,153,0.55); color: #34d399; }
    .sr-check-warn-dot {
      position: absolute; top: -3px; right: -3px; width: 8px; height: 8px;
      border-radius: 50%; background: var(--error, #ef4444); border: 1.5px solid var(--bg-card, #18181b);
    }
    .sr-legend { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; margin-top: 8px; font-size: 11.5px; color: var(--text-secondary, #9ca3af); }
    .sr-legend-item { display: inline-flex; align-items: center; gap: 5px; }
    .sr-legend-swatch { width: 13px; height: 13px; border-radius: 3.5px; display: inline-flex; align-items: center; justify-content: center; font-size: 9px; font-weight: 700; }
    .sr-batch-bar {
      margin-top: 8px; padding: 7px 10px; border-radius: 8px;
      background: var(--bg-secondary, rgba(255,255,255,0.07));
      border: 1px solid var(--border-color, rgba(255,255,255,0.16));
      display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px;
    }
    .sr-select-compact { min-height: 24px; padding: 1px 5px; font-size: 11.5px; width: 78px; }
  `
  root.append(style)
}

function createSvg(paths, size = 12, strokeWidth = 2.4) {
  const ns = 'http://www.w3.org/2000/svg'
  const svg = document.createElementNS(ns, 'svg')
  svg.setAttribute('viewBox', '0 0 24 24')
  svg.setAttribute('width', String(size))
  svg.setAttribute('height', String(size))
  svg.setAttribute('fill', 'none')
  svg.setAttribute('stroke', 'currentColor')
  svg.setAttribute('stroke-width', String(strokeWidth))
  svg.setAttribute('stroke-linecap', 'round')
  svg.setAttribute('stroke-linejoin', 'round')
  for (const d of paths) {
    const p = document.createElementNS(ns, 'path')
    p.setAttribute('d', d)
    svg.append(p)
  }
  return svg
}

function statusBadge(status, t) {
  const map = {
    synced: ['sr-badge sr-badge-ok', t.statusSynced],
    drift: ['sr-badge sr-badge-warn', t.statusDrift],
    pending: ['sr-badge sr-badge-warn', t.statusPending],
    broken: ['sr-badge sr-badge-err', t.statusBroken],
    conflict: ['sr-badge sr-badge-err', t.statusConflict],
  }
  const [cls, label] = map[status] || ['sr-badge', status]
  return el('span', { className: cls, text: label })
}

function scopeLabel(scope, t) {
  return (
    {
      shared: t.scopeShared,
      hermes: t.scopeHermes,
      agy: t.scopeAgy,
      codex: t.scopeCodex,
      claude: t.scopeClaude,
      cursor: t.scopeCursor,
      opencode: t.scopeOpencode,
      ignore: t.scopeIgnore,
    }[scope] || scope
  )
}

function renderAgentHeader(kind, title, count) {
  let iconNode
  if (kind === 'shared') {
    iconNode = el('span', { className: 'sr-agent-icon-shared' }, [
      createSvg(['M12 3 3 7.5 12 12 21 7.5 12 3Z', 'M3 12.5 12 17 21 12.5', 'M3 17.5 12 22 21 17.5'], 12, 2.1),
    ])
  } else {
    const info = AGENT_ICONS[kind]
    iconNode = el('img', {
      className: info?.lightBg ? 'sr-agent-icon sr-agent-icon-lightbg' : 'sr-agent-icon',
      src: info?.src || '',
      alt: info?.label || kind,
    })
  }
  return el('th', { className: 'sr-th-icon', title }, [
    el('div', { className: 'sr-agent-head' }, [
      iconNode,
      el('span', { className: 'sr-agent-count', text: String(count) }),
    ]),
  ])
}

function renderMatrixCell({ col, item, busy, onToggle, t }) {
  const scope = item.effectiveScope
  const isShared = scope === 'shared'
  const isDirect = scope === col
  const isInherited = isShared && col !== 'shared'
  const linkKey = col === 'shared' ? 'agents' : col
  const linkState = item.links?.[linkKey] || 'none'
  const hasIssue = linkState === 'symlink_broken' || linkState === 'conflict'

  let cls = 'sr-check-btn'
  if (col === 'shared' && isDirect) cls += ' sr-check-shared-direct'
  else if (isDirect) cls += ' sr-check-direct'
  else if (isInherited) cls += ' sr-check-inherited'

  const colLabel = col === 'shared' ? t.colShared : `${AGENT_ICONS[col]?.label || col} (${AGENT_ICONS[col]?.pathHint || ''})`
  const stateHint = isDirect ? t.legendDirect : isInherited ? t.legendInherited : `${t.diskState}: ${linkState}`

  const btn = el('button', {
    type: 'button',
    className: cls,
    title: `${colLabel} · ${stateHint} (${linkState})`,
    disabled: busy ? 'true' : null,
    onClick: () => {
      if (col === 'shared') {
        onToggle(item.name, isShared ? 'hermes' : 'shared')
      } else if (isDirect) {
        if (col !== 'hermes') onToggle(item.name, 'hermes')
      } else {
        onToggle(item.name, col)
      }
    },
  }, [
    (isDirect || isInherited) ? createSvg(['M20 6 9 17 4 12'], 11, 3) : null,
    hasIssue ? el('span', { className: 'sr-check-warn-dot', title: linkState }) : null,
  ])

  return el('td', { className: 'sr-td-check' }, [btn])
}

/** @param {HTMLElement} root @param {import('@ekko-studio/plugin-sdk').ClientContext} ctx */
export async function mount(root, ctx) {
  const { lang, dir, t } = pickMessages(ctx.locale)
  root.lang = lang
  root.dir = dir
  root.textContent = ''
  injectStyles(root)
  syncAccentContrast(root)
  const themeObserver = new MutationObserver(() => syncAccentContrast(root))
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['style', 'class'] })

  const container = el('div', { className: 'sr-wrap' })
  root.append(container)

  const uiState = {
    snapshot: null,
    activeTab: 'skills',
    filter: 'all',
    query: '',
    showBundled: false,
    selectedNames: new Set(),
    busy: false,
    draftConfig: null,
  }

  function isHiddenBundled(item) {
    return Boolean(item.bundled && item.effectiveScope === 'hermes' && item.classificationSource !== 'manual')
  }

  function getVisibleSkills(snap) {
    if (!snap) return []
    return uiState.showBundled ? snap.skills : snap.skills.filter(item => !isHiddenBundled(item))
  }

  function computeDisplaySummary(snap) {
    const visible = getVisibleSkills(snap)
    const out = { total: visible.length, shared: 0, hermes: 0, agy: 0, codex: 0, claude: 0, cursor: 0, opencode: 0, ignore: 0, dedicated: 0, pending: 0, drift: 0, broken: 0, conflict: 0 }
    for (const item of visible) {
      if (Object.hasOwn(out, item.effectiveScope)) out[item.effectiveScope] += 1
      if (ALL_CODING_AGENTS.includes(item.effectiveScope)) out.dedicated += 1
      if (item.status === 'pending') out.pending += 1
      if (item.status === 'drift') out.drift += 1
      if (item.status === 'broken') out.broken += 1
      if (item.status === 'conflict') out.conflict += 1
    }
    return out
  }

  async function loadDashboard() {
    uiState.busy = true
    render()
    try {
      const snapshot = await ctx.rpc.call('get-dashboard')
      uiState.snapshot = snapshot
      uiState.draftConfig = structuredClone(snapshot.config)
      const alive = new Set(snapshot.skills.map(s => s.name))
      for (const n of [...uiState.selectedNames]) if (!alive.has(n)) uiState.selectedNames.delete(n)
    } catch (error) {
      ctx.ui.notify(error?.message || String(error), 'error')
    } finally {
      uiState.busy = false
      render()
    }
  }

  async function runReconcile({ dryRun = false, initializeBaseline = false } = {}) {
    if (!dryRun) {
      const count = uiState.snapshot?.previewActions?.length || 0
      const msg = initializeBaseline ? t.confirmInit : fmt(t.confirmSync, { count })
      if (!(await ctx.ui.confirm(msg))) return
    }
    uiState.busy = true
    render()
    try {
      const report = await ctx.rpc.call(dryRun ? 'scan-preview' : 'reconcile-now', { dryRun, initializeBaseline })
      if (dryRun) {
        uiState.activeTab = 'preview'
        ctx.ui.notify(fmt(t.previewToast, { actions: report.actions.length }), 'info')
      } else {
        ctx.ui.notify(fmt(t.syncedToast, { applied: report.appliedCount, pending: report.pendingCount }), 'success')
      }
      await loadDashboard()
    } catch (error) {
      uiState.busy = false
      render()
      ctx.ui.notify(error?.message || String(error), 'error')
    }
  }

  async function changeScope(name, scope, { force = false } = {}) {
    uiState.busy = true
    render()
    try {
      await ctx.rpc.call('set-scope', { name, scope, applyNow: true, ...(force ? { force: true } : {}) })
      ctx.ui.notify(fmt(t.scopeUpdated, { name, scope: scopeLabel(scope, t) }), 'success')
      await loadDashboard()
    } catch (error) {
      uiState.busy = false
      render()
      ctx.ui.notify(error?.message || String(error), 'error')
    }
  }

  async function batchChangeScope(scope) {
    const names = [...uiState.selectedNames]
    if (names.length === 0) return
    uiState.busy = true
    render()
    try {
      await ctx.rpc.call('batch-set-scope', { names, scope, applyNow: true })
      uiState.selectedNames.clear()
      ctx.ui.notify(fmt(t.batchUpdated, { count: names.length, scope: scopeLabel(scope, t) }), 'success')
      await loadDashboard()
    } catch (error) {
      uiState.busy = false
      render()
      ctx.ui.notify(error?.message || String(error), 'error')
    }
  }

  async function saveDraftConfig() {
    if (!uiState.draftConfig) return
    uiState.busy = true
    render()
    try {
      await ctx.rpc.call('save-config', uiState.draftConfig)
      ctx.ui.notify(t.saved, 'success')
      await loadDashboard()
    } catch (error) {
      uiState.busy = false
      render()
      ctx.ui.notify(error?.message || String(error), 'error')
    }
  }

  function renderSkillsTab(snap) {
    const fragment = document.createDocumentFragment()
    const activeAgents = snap.activeAgents || ['hermes', 'agy', 'codex']
    const availableScopes = ['shared', ...activeAgents, 'ignore']
    const pendingSkills = snap.skills.filter(s => s.status === 'pending')

    if (pendingSkills.length > 0) {
      fragment.append(
        el('div', { className: 'sr-card' }, [
          el('div', { style: 'font-weight:600;margin-bottom:6px;', text: `${t.pendingTitle} (${pendingSkills.length})` }),
          ...pendingSkills.map(item =>
            el('div', { className: 'sr-pending-row' }, [
              el('div', {}, [
                el('div', { style: 'font-weight:600;', text: item.name }),
                el('div', { className: 'sr-muted', text: `${item.reason} (${Math.round(item.confidence * 100)}%)` }),
              ]),
              el(
                'div',
                { className: 'sr-actions' },
                availableScopes.map(sc =>
                  el('button', {
                    className: sc === item.effectiveScope ? 'sr-btn sr-btn-sm sr-btn-primary' : 'sr-btn sr-btn-sm',
                    text: scopeLabel(sc, t),
                    disabled: uiState.busy ? 'true' : null,
                    onClick: () => changeScope(item.name, sc),
                  }),
                ),
              ),
            ]),
          ),
        ]),
      )
    }

    const visibleSkills = getVisibleSkills(snap)
    const ds = computeDisplaySummary(snap)
    const filterOptions = [
      ['all', `${t.all} (${ds.total})`],
      ['shared', `${t.scopeShared} (${ds.shared})`],
      ['hermes', `${t.scopeHermes} (${ds.hermes})`],
      ...(ds.dedicated > 0 ? [['dedicated', `${t.statDedicated} (${ds.dedicated})`]] : []),
      ...(ds.drift > 0 ? [['drift', `${t.statusDrift} (${ds.drift})`]] : []),
      ...(ds.broken > 0 ? [['broken', `${t.statusBroken} (${ds.broken})`]] : []),
      ...(ds.conflict > 0 ? [['conflict', `${t.statusConflict} (${ds.conflict})`]] : []),
    ]

    const searchInput = el('input', {
      className: 'sr-input',
      type: 'search',
      placeholder: t.searchPlaceholder,
      value: uiState.query,
    })
    searchInput.addEventListener('input', e => { uiState.query = e.target.value; render() })

    const bundledToggle = snap.summary.bundledHidden > 0
      ? el('button', {
          type: 'button',
          className: uiState.showBundled ? 'sr-chip active' : 'sr-chip',
          text: `${t.showBundled} (${snap.summary.bundledHidden})`,
          onClick: () => { uiState.showBundled = !uiState.showBundled; render() },
        })
      : null

    const toolbar = el('div', { className: 'sr-toolbar' }, [
      el('div', { className: 'sr-chips' }, [
        ...filterOptions.map(([key, label]) =>
          el('button', {
            className: uiState.filter === key ? 'sr-chip active' : 'sr-chip',
            text: label,
            onClick: () => { uiState.filter = key; render() },
          }),
        ),
        bundledToggle,
      ]),
      searchInput,
    ])

    const q = uiState.query.trim().toLowerCase()
    const filtered = visibleSkills.filter(item => {
      if (uiState.filter === 'dedicated') {
        if (!ALL_CODING_AGENTS.includes(item.effectiveScope)) return false
      } else if (uiState.filter !== 'all') {
        if (ALL_SCOPES.includes(uiState.filter) && item.effectiveScope !== uiState.filter) return false
        if (!ALL_SCOPES.includes(uiState.filter) && item.status !== uiState.filter) return false
      }
      if (q && !item.name.toLowerCase().includes(q) && !item.description.toLowerCase().includes(q)) return false
      return true
    })

    const tableCard = el('div', { className: 'sr-card' }, [
      toolbar,
      el('div', { className: 'sr-legend' }, [
        el('span', { className: 'sr-legend-item' }, [
          el('span', { className: 'sr-legend-swatch', style: 'background:#10b981;color:#052e16;', text: '✓' }),
          t.scopeShared,
        ]),
        el('span', { className: 'sr-legend-item' }, [
          el('span', { className: 'sr-legend-swatch', style: 'background:#ea580c;color:#fff;', text: '✓' }),
          t.legendDirect,
        ]),
        el('span', { className: 'sr-legend-item' }, [
          el('span', { className: 'sr-legend-swatch', style: 'background:rgba(16,185,129,0.2);color:#34d399;border:1px solid rgba(52,211,153,0.5);', text: '✓' }),
          t.legendInherited,
        ]),
        el('span', { className: 'sr-muted', text: `· ${t.legendHint}` }),
      ]),
    ])

    if (uiState.selectedNames.size > 0) {
      tableCard.append(
        el('div', { className: 'sr-batch-bar' }, [
          el('strong', { style: 'font-size:12.5px;', text: fmt(t.batchSelected, { count: uiState.selectedNames.size }) }),
          el('div', { className: 'sr-actions' }, [
            el('button', { className: 'sr-btn sr-btn-sm sr-btn-primary', text: t.scopeShared, disabled: uiState.busy ? 'true' : null, onClick: () => batchChangeScope('shared') }),
            el('button', { className: 'sr-btn sr-btn-sm', text: t.scopeHermes, disabled: uiState.busy ? 'true' : null, onClick: () => batchChangeScope('hermes') }),
            el('button', { className: 'sr-btn sr-btn-sm', text: t.scopeIgnore, disabled: uiState.busy ? 'true' : null, onClick: () => batchChangeScope('ignore') }),
            el('button', { className: 'sr-btn sr-btn-sm', text: t.batchClear, onClick: () => { uiState.selectedNames.clear(); render() } }),
          ]),
        ]),
      )
    }

    if (filtered.length === 0) {
      tableCard.append(el('p', { className: 'sr-muted', style: 'margin-top:12px;', text: t.noSkills }))
    } else {
      const allFilteredSelected = filtered.length > 0 && filtered.every(i => uiState.selectedNames.has(i.name))
      const selectAllBox = el('input', { type: 'checkbox' })
      selectAllBox.checked = allFilteredSelected
      selectAllBox.addEventListener('change', e => {
        if (e.target.checked) filtered.forEach(i => uiState.selectedNames.add(i.name))
        else filtered.forEach(i => uiState.selectedNames.delete(i.name))
        render()
      })

      const tbody = el(
        'tbody',
        {},
        filtered.map(item => {
          const rowBox = el('input', { type: 'checkbox' })
          rowBox.checked = uiState.selectedNames.has(item.name)
          rowBox.addEventListener('change', e => {
            if (e.target.checked) uiState.selectedNames.add(item.name)
            else uiState.selectedNames.delete(item.name)
            render()
          })

          const select = el(
            'select',
            { className: 'sr-select sr-select-compact', disabled: uiState.busy ? 'true' : null },
            availableScopes.map(sc => {
              const opt = el('option', { value: sc, text: scopeLabel(sc, t) })
              if (sc === item.effectiveScope) opt.selected = true
              return opt
            }),
          )
          select.addEventListener('change', e => changeScope(item.name, e.target.value))

          return el('tr', {}, [
            el('td', { className: 'sr-td-sel' }, [rowBox]),
            el('td', {}, [
              el('div', { style: 'font-weight:600;display:flex;align-items:center;gap:5px;flex-wrap:wrap;' }, [
                el('span', { text: item.name }),
                statusBadge(item.status, t),
                item.bundled ? el('span', { className: 'sr-badge', text: t.bundledBadge }) : null,
                item.status === 'conflict' && item.links?.agents === 'symlink_other'
                  ? el('button', {
                      className: 'sr-btn sr-btn-sm',
                      text: t.takeOverBtn,
                      disabled: uiState.busy ? 'true' : null,
                      onClick: async () => {
                        if (!(await ctx.ui.confirm(fmt(t.confirmTakeOver, { name: item.name, profile: snap.profile || 'default' })))) return
                        await changeScope(item.name, 'shared', { force: true })
                      },
                    })
                  : null,
              ]),
              item.description ? el('div', { className: 'sr-muted', text: item.description.slice(0, 110) }) : null,
              el('div', { className: 'sr-mono sr-muted', text: `${item.sourceRoot}: ${item.relativePath}` }),
            ]),
            renderMatrixCell({ col: 'shared', item, busy: uiState.busy, onToggle: changeScope, t }),
            ...activeAgents.map(agentKey => renderMatrixCell({ col: agentKey, item, busy: uiState.busy, onToggle: changeScope, t })),
            el('td', { style: 'width:84px;padding:6px 4px;' }, [select]),
          ])
        }),
      )

      const table = el('table', { className: 'sr-table' }, [
        el('thead', {}, [
          el('tr', {}, [
            el('th', { className: 'sr-th-sel' }, [selectAllBox]),
            el('th', { text: t.colSkill }),
            renderAgentHeader('shared', t.colShared, ds.shared),
            ...activeAgents.map(agentKey => {
              const activeCount = (ds[agentKey] || 0) + ds.shared
              const info = AGENT_ICONS[agentKey]
              const pathHint = agentKey === 'hermes' && snap.roots?.hermes ? snap.roots.hermes : (info?.pathHint || '')
              return renderAgentHeader(agentKey, `${info?.label || agentKey} (${pathHint})`, activeCount)
            }),
            el('th', { text: t.colScope }),
          ]),
        ]),
        tbody,
      ])
      tableCard.append(el('div', { className: 'sr-table-wrap' }, [table]))
    }

    fragment.append(tableCard)
    return fragment
  }

  function renderPreviewTab(snap) {
    const actions = snap.previewActions || []
    const card = el('div', { className: 'sr-card' })
    if (actions.length === 0) {
      card.append(el('div', { className: 'sr-muted', text: t.noActions }))
      return card
    }
    const opMeta = {
      create_symlink: ['sr-badge sr-badge-ok', '+ CREATE'],
      repair_symlink: ['sr-badge sr-badge-warn', '~ REPAIR'],
      remove_symlink: ['sr-badge sr-badge-warn', '- REMOVE'],
      skip_conflict: ['sr-badge sr-badge-err', '! CONFLICT'],
    }
    card.append(
      el('div', { className: 'sr-table-wrap' }, [
        el('table', { className: 'sr-table' }, [
          el('tbody', {}, actions.map(act => {
            const [cls, label] = opMeta[act.op] || ['sr-badge', act.op]
            return el('tr', {}, [
              el('td', {}, [el('span', { className: cls, text: label })]),
              el('td', { style: 'font-weight:600;', text: act.skillName }),
              el('td', { className: 'sr-mono', text: act.targetPath ? `${act.linkPath} -> ${act.targetPath}` : act.linkPath }),
              el('td', { className: 'sr-muted', text: act.reason }),
            ])
          })),
        ]),
      ]),
    )
    return card
  }

  function renderSettingsTab() {
    const cfg = uiState.draftConfig
    const card = el('div', { className: 'sr-card' })

    // Active agents selection
    const agentChecks = ALL_CODING_AGENTS.map(agentKey => {
      const box = el('input', { type: 'checkbox' })
      box.checked = (cfg.enabledAgents || []).includes(agentKey)
      box.addEventListener('change', e => {
        const list = new Set(cfg.enabledAgents || [])
        if (e.target.checked) list.add(agentKey)
        else list.delete(agentKey)
        cfg.enabledAgents = [...list]
      })
      return el('label', { style: 'display:inline-flex;align-items:center;gap:5px;cursor:pointer;' }, [
        box,
        AGENT_ICONS[agentKey]?.label || agentKey,
      ])
    })

    const modeSelect = el('select', { className: 'sr-select' }, [
      el('option', { value: 'auto_high_confidence', text: t.autoModeHigh }),
      el('option', { value: 'review_all', text: t.autoModeReview }),
    ])
    modeSelect.value = cfg.autoMode
    modeSelect.addEventListener('change', e => { cfg.autoMode = e.target.value })

    const thresholdInput = el('input', {
      className: 'sr-input', type: 'number', min: '0.5', max: '1', step: '0.05', style: 'width:88px;', value: String(cfg.confidenceThreshold),
    })
    thresholdInput.addEventListener('change', e => {
      const val = Number(e.target.value)
      if (Number.isFinite(val)) cfg.confidenceThreshold = Math.min(1, Math.max(0.5, val))
    })

    const llmCheck = el('input', { type: 'checkbox' })
    llmCheck.checked = Boolean(cfg.enableLlm)
    llmCheck.addEventListener('change', e => { cfg.enableLlm = e.target.checked })

    const modelText = cfg.classifierModel ? `${cfg.classifierModel.provider} / ${cfg.classifierModel.model}` : t.modelUnset

    card.append(
      el('div', { className: 'sr-form-row' }, [el('strong', { style: 'font-size:13px;', text: `${t.activeAgentsLabel}:` }), ...agentChecks]),
      el('div', { className: 'sr-form-row' }, [el('label', { text: `${t.autoModeLabel}:` }), modeSelect]),
      el('div', { className: 'sr-form-row' }, [el('label', { text: `${t.thresholdLabel}:` }), thresholdInput]),
      el('div', { className: 'sr-form-row' }, [llmCheck, el('label', { text: t.enableLlmLabel })]),
      el('div', { className: 'sr-form-row' }, [
        el('span', { text: `${t.modelLabel}:` }),
        el('span', { className: 'sr-mono', text: modelText }),
        el('button', {
          className: 'sr-btn sr-btn-sm',
          text: t.pickModel,
          onClick: async () => {
            const picked = await ctx.ui.selectModel({
              current: cfg.classifierModel ? { provider: cfg.classifierModel.provider, model: cfg.classifierModel.model } : undefined,
            })
            if (picked) {
              cfg.classifierModel = {
                provider: picked.provider,
                model: picked.model,
                ...(picked.profile ? { profile: picked.profile } : {}),
                ...(picked.apiMode ? { apiMode: picked.apiMode } : {}),
              }
              cfg.enableLlm = true
              render()
            }
          },
        }),
        cfg.classifierModel
          ? el('button', { className: 'sr-btn sr-btn-sm', text: t.clearModel, onClick: () => { delete cfg.classifierModel; render() } })
          : null,
      ]),
    )

    const rulesWrap = el('div', { style: 'margin-top:14px;' }, [
      el('div', { style: 'display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;' }, [
        el('strong', { text: t.rulesTitle }),
        el('button', {
          className: 'sr-btn sr-btn-sm',
          text: t.addRule,
          onClick: () => {
            cfg.rules.push({ id: `custom-${Date.now().toString(36)}`, pattern: '^my-prefix-', target: 'name', scope: 'shared', enabled: true, note: '' })
            render()
          },
        }),
      ]),
    ])

    cfg.rules.forEach((rule, index) => {
      const enabledBox = el('input', { type: 'checkbox' })
      enabledBox.checked = Boolean(rule.enabled)
      enabledBox.addEventListener('change', e => { rule.enabled = e.target.checked })

      const patInput = el('input', { className: 'sr-input sr-mono', value: rule.pattern })
      patInput.addEventListener('input', e => { rule.pattern = e.target.value })

      const targetSel = el('select', { className: 'sr-select' }, ['name', 'path', 'content'].map(v => el('option', { value: v, text: v })))
      targetSel.value = rule.target
      targetSel.addEventListener('change', e => { rule.target = e.target.value })

      const scopeSel = el('select', { className: 'sr-select' }, ALL_SCOPES.map(sc => el('option', { value: sc, text: scopeLabel(sc, t) })))
      scopeSel.value = rule.scope
      scopeSel.addEventListener('change', e => { rule.scope = e.target.value })

      const noteInput = el('input', { className: 'sr-input', value: rule.note || '', placeholder: 'note' })
      noteInput.addEventListener('input', e => { rule.note = e.target.value })

      rulesWrap.append(
        el('div', { className: 'sr-rule-row' }, [
          enabledBox, patInput, targetSel, scopeSel, noteInput,
          el('button', { className: 'sr-btn sr-btn-sm', text: t.delete, onClick: () => { cfg.rules.splice(index, 1); render() } }),
        ]),
      )
    })

    card.append(
      rulesWrap,
      el('div', { style: 'margin-top:14px;' }, [
        el('button', { className: 'sr-btn sr-btn-primary', text: t.saveSettings, disabled: uiState.busy ? 'true' : null, onClick: saveDraftConfig }),
      ]),
    )
    return card
  }

  function renderLogsTab(snap) {
    const card = el('div', { className: 'sr-card' })
    const logs = snap.recentLogs || []
    if (logs.length === 0) {
      card.append(el('div', { className: 'sr-muted', text: t.noLogs }))
      return card
    }
    card.append(
      el('table', { className: 'sr-table' }, [
        el('tbody', {}, logs.map(log => el('tr', {}, [
          el('td', { className: 'sr-mono sr-muted', style: 'white-space:nowrap;', text: new Date(log.timestamp).toLocaleString() }),
          el('td', {}, [el('span', { className: log.level === 'error' ? 'sr-badge sr-badge-err' : log.level === 'warn' ? 'sr-badge sr-badge-warn' : 'sr-badge sr-badge-ok', text: log.level })]),
          el('td', { text: log.message }),
        ]))),
      ]),
    )
    return card
  }

  function render() {
    container.textContent = ''
    const snap = uiState.snapshot

    container.append(
      el('div', { className: 'sr-header' }, [
        el('div', {}, [
          el('div', { style: 'display:flex;align-items:center;gap:8px;flex-wrap:wrap;' }, [
            el('h2', { className: 'sr-title', text: t.title }),
            snap?.profile ? el('span', { className: 'sr-badge sr-badge-ok', text: `Profile: ${snap.profile}` }) : null,
          ]),
          el('div', { className: 'sr-sub', text: snap?.profile ? fmt(t.profileHint, { profile: snap.profile }) : t.subtitle }),
        ]),
        el('div', { className: 'sr-actions' }, [
          el('button', { className: 'sr-btn', text: t.refresh, disabled: uiState.busy ? 'true' : null, onClick: loadDashboard }),
          el('button', { className: 'sr-btn', text: t.dryRun, disabled: uiState.busy ? 'true' : null, onClick: () => runReconcile({ dryRun: true }) }),
          snap && !snap.initialized
            ? el('button', { className: 'sr-btn sr-btn-primary', text: t.initBaseline, disabled: uiState.busy ? 'true' : null, onClick: () => runReconcile({ dryRun: false, initializeBaseline: true }) })
            : el('button', { className: 'sr-btn sr-btn-primary', text: t.syncNow, disabled: uiState.busy ? 'true' : null, onClick: () => runReconcile({ dryRun: false }) }),
        ]),
      ]),
    )

    if (!snap) {
      container.append(el('div', { className: 'sr-card sr-muted', text: t.loading }))
      return
    }

    if (!snap.initialized) {
      container.append(
        el('div', { className: 'sr-card sr-banner' }, [
          el('div', { style: 'max-width:760px;' }, [
            el('div', { style: 'font-weight:600;margin-bottom:4px;', text: t.initBannerTitle }),
            el('div', { className: 'sr-muted', text: fmt(t.initBannerBody, { total: snap.summary.total, actions: snap.previewActions.length }) }),
          ]),
          el('button', { className: 'sr-btn sr-btn-primary', text: t.initBaseline, disabled: uiState.busy ? 'true' : null, onClick: () => runReconcile({ dryRun: false, initializeBaseline: true }) }),
        ]),
      )
    }

    const ds = computeDisplaySummary(snap)
    const stats = [
      [t.statTotal, ds.total],
      [t.statShared, ds.shared],
      [t.statHermes, ds.hermes],
      [t.statDedicated, ds.dedicated],
      [t.statPending, ds.pending],
      [t.statDrift, ds.drift + ds.broken + ds.conflict],
    ]
    container.append(
      el('div', { className: 'sr-stats' }, stats.map(([lbl, val]) => el('div', { className: 'sr-card sr-stat' }, [
        el('div', { className: 'sr-stat-val', text: String(val) }),
        el('div', { className: 'sr-stat-lbl', text: lbl }),
      ]))),
    )

    const tabs = [
      ['skills', t.tabSkills],
      ['preview', `${t.tabPreview} (${snap.previewActions.length})`],
      ['settings', t.tabSettings],
      ['logs', `${t.tabLogs} (${snap.recentLogs.length})`],
    ]
    container.append(
      el('div', { className: 'sr-tabs' }, tabs.map(([id, label]) => el('button', {
        className: uiState.activeTab === id ? 'sr-tab active' : 'sr-tab',
        text: label,
        onClick: () => { uiState.activeTab = id; render() },
      }))),
    )

    if (uiState.activeTab === 'skills') container.append(renderSkillsTab(snap))
    else if (uiState.activeTab === 'preview') container.append(renderPreviewTab(snap))
    else if (uiState.activeTab === 'settings') container.append(renderSettingsTab())
    else container.append(renderLogsTab(snap))
  }

  const unsubscribe = ctx.messages?.on?.('skills.updated', () => {
    if (!uiState.busy) loadDashboard()
  })

  await loadDashboard()
  return () => {
    themeObserver.disconnect()
    unsubscribe?.()
  }
}

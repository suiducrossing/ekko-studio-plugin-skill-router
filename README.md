# Skill Router — Ekko Studio Plugin

Cross-agent skill manager and automatic symlink router for **Ekko Studio** (`hermes-web-ui`), built with official Studio Plugin SDK v1 (zero build step, pure ESM).

> **简体中文说明在下方** ↓

## Architecture & Design Principles

- **Hermes Skills as Single Source of Truth (Profile-Aware)**: Skill Router follows your active Studio/Hermes profile (`$HERMES_HOME/skills` for `default`, `$HERMES_HOME/profiles/<profile>/skills` for named profiles) and distributes symlinks out to your coding agents. Because Ekko Studio shares coding-agent skill folders globally across profiles while isolating Hermes skills per profile, Skill Router isolates per-profile state (`overrides` / `pending`) and protects `~/.agents/skills` against silent cross-profile overwrites (requiring explicit confirmation before taking over a shared link owned by another profile).
- **Built-in / System Skills Excluded Automatically**: Each agent's own built-in skills are excluded from cross-agent routing so they never pollute other agents' context:
  - **Hermes / Studio built-in skills** (detected via `.bundled_manifest`, `.webui-managed-skills.json`, `$HERMES_HOME/hermes-agent/{skills,optional-skills}`, and `author: Hermes Agent`) stay Hermes-only and are hidden by default (with a one-click toggle to reveal and share any of them if desired).
  - **Codex `.system`**, **Antigravity `builtin`**, and hidden directories are skipped automatically.
- **Multi-Agent Support with Auto-Detection**: Supports **Hermes**, **Antigravity** (`~/.gemini/config/skills`), **Codex** (`~/.codex/skills`), **Claude Code** (`~/.claude/skills`), **Cursor** (`~/.cursor/skills`), and **OpenCode** (`~/.config/opencode/skills`), plus the shared hub `~/.agents/skills`.
  - Agents that natively read `~/.agents/skills` (Antigravity, Codex, Cursor, OpenCode) receive shared skills via `~/.agents/skills` with redundant per-agent symlinks cleaned up automatically.
  - Agents that do not read `~/.agents/skills` (such as **Claude Code**) automatically receive direct `~/.claude/skills/<name>` links when enabled.
- **Zero-Destruction Safety**: Only creates, repairs, or removes managed symlinks (using Windows directory `junction` on `win32` without requiring Administrator privileges). Never moves or deletes physical directories; unmanaged conflicts are skipped and flagged.
- **3-Tier Classification**:
  1. Manual override / `SKILL.md` YAML frontmatter (`scope: shared | hermes | agy | codex | claude | cursor | opencode | ignore` or `agents: [...]`)
  2. Deterministic local regex rules (zero tokens)
  3. Optional Studio LLM classifier via `ctx.host.models.respond` + `ctx.ui.selectModel()` (cached by `SKILL.md` SHA-256)

## Installation

### Option 1: Ekko Studio Plugin Center (Recommended)
1. Open **Ekko Studio → Plugins → Install**.
2. Paste this repository URL: `https://github.com/suiducrossing/ekko-studio-plugin-skill-router`
3. Confirm trust and click **Enable**.
4. Open **Skill Router** from the primary sidebar, review the Dry-Run preview, and click **Confirm & Initialize**.

### Option 2: Local Development Link
```bash
git clone https://github.com/suiducrossing/ekko-studio-plugin-skill-router.git
ekko-studio plugins link /absolute/path/to/ekko-studio-plugin-skill-router
```

## MCP Tools & Chat Commands

- **MCP Tools** (exposed on `ekko-studio-plugins`): `list`, `scan`, `set_scope`, `reconcile`
- **Chat Commands**: `/skill-router:status`, `/skill-router:sync [dry-run|init]`, `/skill-router:set <skill> <scope>`

## Development & Verification

```bash
npm run harness:check
npm test
npm run prepack
```

---

## 中文说明

**Skill Router** 是面向 **Ekko Studio** 的跨 Agent 技能分流与软链管理插件（严格遵循官方 SDK v1 与契约校验，零构建纯 ESM）。

### 核心特性

- **以 Hermes Skills 为主源并原生跟随多 Profile**：自动跟随当前 Studio/Hermes Profile（`default` 使用 `$HERMES_HOME/skills`，命名 Profile 使用 `$HERMES_HOME/profiles/<profile>/skills`）；因为 Coding Agent 技能在宿主机全局共享而仅 Hermes 技能按 Profile 隔离，插件按 Profile 隔离配置状态，并对 `~/.agents/skills` 做跨 Profile 同名冲突保护（不静默覆盖其他 Profile 的共享软链，需显式确认接管）。
- **自动屏蔽各 Agent 自带内置技能**：自动识别并隐藏 Hermes/Studio 官方内置技能，自动跳过 Codex `.system`、Antigravity `builtin` 等系统目录，避免跨端污染上下文；界面保留「显示官方内置」一键展开开关。
- **全系主流 Agent 自动探测 + 紧凑图标矩阵**：支持 Hermes、Antigravity、Codex、Claude Code、Cursor、OpenCode；自动探测本机已安装端，界面采用紧凑复选框矩阵，最左侧为「跨端共享」，支持行首多选批量切换。
- **零破坏安全边界与跨平台兼容**：绝不移动或删除物理目录；Windows 下使用 `junction` 目录联接，无需管理员权限；首次运行强制基线保护，未确认初始化前后台仅 Dry-Run。
- **三层自动分类**：手动覆盖 / `SKILL.md` frontmatter `scope` → 本地零 Token 规则 → 可选 Studio 轻量模型分类（按内容 SHA-256 缓存，高置信度自动同步，低置信度进待审核队列）。

### 许可

本插件业务代码采用 [MIT License](LICENSE)，随附 Studio Plugin SDK 保留其原始 [MIT 许可](sdk/LICENSE) 与 [署名声明](sdk/NOTICE)。

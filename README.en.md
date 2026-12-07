# Skill Router — Cross-Agent Skill Manager for Ekko Studio

<p align="center"><img src="./assets/icon.png" width="96" height="96" alt="Skill Router Icon"></p>

**In one sentence:** Keep Hermes Skills as your single source of truth in **Ekko Studio** (`hermes-web-ui`), and distribute shared or agent-dedicated skills to Antigravity, Codex, Claude Code, Cursor, and OpenCode through safe symlinks — without duplicating files, deleting directories, or polluting agents with each other's built-in skills.

> Quick install: Open **Ekko Studio → Plugins → Install**, paste `https://github.com/suiducrossing/ekko-studio-plugin-skill-router`, confirm trust, click **Install**, then **Enable**.
>
> 简体中文：[README.md](./README.md)

## What Problems It Solves

- **Fragmented skill folders**: Each coding agent reads different paths (`~/.hermes/skills`, `~/.agents/skills`, `~/.gemini/config/skills`, `~/.codex/skills`, `~/.claude/skills`, `~/.cursor/skills`, `~/.config/opencode/skills`). Manual copies drift out of sync immediately.
- **Built-in skill noise**: Hermes ships 100+ built-in skills, Codex has `.system`, and Antigravity has `builtin`. Naive symlinking floods every agent's context with irrelevant built-ins.
- **Multi-profile asymmetry**: In Ekko Studio, **only Hermes isolates skills per profile** (`~/.hermes/skills` vs `~/.hermes/profiles/<profile>/skills`), while all coding agents read machine-global directories. Skill Router follows your active profile, isolates per-profile state, and guards `~/.agents/skills` against silent cross-profile overwrites.
- **Zero-destruction safety**: Only creates, repairs, or removes managed symlinks (using Windows directory `junction` on `win32` with no Administrator privileges needed). Physical directories are never moved or deleted.

## Prerequisites

| Requirement | Notes |
| --- | --- |
| Ekko Studio (`hermes-web-ui`) | Built for official Plugin SDK `apiVersion: 1`, verified on `0.8.39` |
| Studio Super Admin | Required to install and enable plugins |
| Node.js **≥ 20** | Zero build step, pure ESM (tested on Node 24 in CI) |
| OS | Linux, WSL2, macOS, Windows (`junction` symlinks) |

> **Permissions notice**: Declares `ui`, `api.read`, `tools`, `commands`, `events`, `actions`, `scheduler`, and `models`. Studio permissions scope host APIs rather than OS-level sandboxing; the plugin runs under the same OS user as Ekko Studio. Install only from sources you trust.

## Installation

1. Sign in to Ekko Studio as Super Admin → **Plugins → Install**.
2. Paste `https://github.com/suiducrossing/ekko-studio-plugin-skill-router` (root repo URL only, without `/tree/main`), confirm trust, click **Install**, then **Enable**.
3. Open **Skill Router** from the main sidebar. Review the Dry-Run preview and click **Confirm & Initialize** on first run.

## Configuration & Usage

- **Frontmatter scope declaration (recommended, zero tokens)**: Add `scope: shared | hermes | agy | codex | claude | cursor | opencode | ignore` (or `agents: [...]`) to any `SKILL.md` frontmatter.
- **3-tier classification**: Manual / frontmatter → deterministic local regex rules → optional Studio LLM classifier via `ctx.host.models.respond` + `ctx.ui.selectModel()` (cached by SHA-256).
- **MCP tools** (on `ekko-studio-plugins`): `list`, `scan`, `set_scope` (`skill-router__set_uscope`), `reconcile`.
- **Chat commands**: `/skill-router:status`, `/skill-router:sync [dry-run|init]`, `/skill-router:set <name> <scope>`.

## Troubleshooting & Known Caveats

- **Shared skills appear in coding agents across profiles**: Expected Studio behavior — coding agent skill roots are global on disk; keep profile-private skills set to `hermes`.
- **Cross-profile `CONFLICT` badge**: Another Hermes profile already owns `~/.agents/skills/<name>`. Use the **Take Over Shared Link** button (explicit confirmation / `force: true`) if you intend to switch the source.
- **Physical directory `CONFLICT`**: An unmanaged physical folder exists at the link slot. Move or inspect it manually so no data is ever lost, then run **Sync Now**.

## Security & Privacy

- Never moves or deletes physical skill directories or unmanaged external symlinks.
- Stores **zero API keys or tokens**; optional LLM classification runs through Studio's `ctx.host.models.respond` using `{ provider, model }` references only.
- Zero telemetry and zero outbound network calls to the maintainer or any third party.
- Full contracts and storage layout are documented in [contracts/plugin.json](./contracts/plugin.json) and [docs/CONTRACTS.md](./docs/CONTRACTS.md).

## License & Development

MIT License ([LICENSE](./LICENSE)); bundled Ekko Studio SDK retains its original MIT license ([sdk/LICENSE](./sdk/LICENSE), [sdk/NOTICE](./sdk/NOTICE)).

```bash
npm run harness:check
npm test
npm run prepack
```

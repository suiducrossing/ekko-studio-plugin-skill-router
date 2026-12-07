# Skill Router Contracts & Behavior

Maintained alongside [contracts/plugin.json](../contracts/plugin.json). This document explains routing semantics, safety boundaries, cross-platform behavior, and storage compatibility.

## Source of Truth & Built-in Skill Exclusion

- **Hermes Skills (Profile-Aware)** is the canonical source of truth: `$HERMES_HOME/skills` for `default`, and `$HERMES_HOME/profiles/<profile>/skills` for named profiles. Coding agent skill roots (`~/.agents/skills`, `~/.gemini/config/skills`, `~/.codex/skills`, `~/.claude/skills`, `~/.cursor/skills`, `~/.config/opencode/skills`) are machine-global in Ekko Studio.
- **Cross-profile collision guard**: When a skill name in `~/.agents/skills/<name>` already points to a live directory owned by another Hermes profile, `planSkillActions` emits `skip_conflict` instead of silently overwriting it unless `set-scope` is explicitly called with `force: true`; removing a skill from `shared` in profile B never unlinks a symlink pointing to profile A.
- Each agent's own built-in/system skills are excluded from routing:
  - Hermes / Studio official built-in skills (`.bundled_manifest`, `.webui-managed-skills.json`, `$HERMES_HOME/hermes-agent/{skills,optional-skills}`, and `author: Hermes Agent`) are marked `bundled: true`, kept Hermes-only by default, and hidden in the main view unless expanded.
  - Codex `.system`, Antigravity `builtin`, and hidden dotfiles/directories are skipped during scanning.
- **Supported target agents**: Antigravity (`~/.gemini/config/skills`), Codex (`~/.codex/skills`), Claude Code (`~/.claude/skills`), Cursor (`~/.cursor/skills`), and OpenCode (`~/.config/opencode/skills`), plus the shared hub (`~/.agents/skills`).
- `shared` skills link into `~/.agents/skills/<name>` (natively read by Antigravity, Codex, Cursor, and OpenCode), link into `~/.claude/skills/<name>` when Claude Code is active (since Claude Code does not read `~/.agents/skills`), and link into `$HERMES_HOME/skills/<name>` if the physical source lives externally.
- On Windows, directory symlinks use `'junction'` so standard non-administrator accounts can sync without `EPERM` errors.

## Safety Boundaries

- Never moves or deletes physical skill directories; conflicting non-managed physical directories emit `skip_conflict`.
- Before baseline initialization (`state.initialized === false`), background triggers run in `dryRun: true` until explicitly confirmed via `initializeBaseline: true`.

## Storage Compatibility

- Global `config` (v1) and `default` profile `state` (v1) live in `ctx.state.plugin`; named profiles store isolated state under `profile:<name>` while sharing the global `managedLinks` index. Added fields (`profile`, `force`, `enabledAgents`, `bundled`, `claude`/`cursor`/`opencode` scopes) are strictly additive and backward-compatible.

# Skill Router · Ekko Studio 跨 Agent 技能分流与软链管理插件

<p align="center"><img src="./assets/icon.png" width="96" height="96" alt="Skill Router 图标"></p>

**一句话：** 在 Ekko Studio（`hermes-web-ui`）里同时用 Hermes、Antigravity、Codex、Claude Code、Cursor、OpenCode 时，以 Hermes Skills 为单一实体源，用一块紧凑图标矩阵把“跨端共享技能”和“单端专属技能”通过安全软链精准分发到位——不搬文件、不删目录、不让内置技能互相污染。

> 直接装：Studio「插件中心 → 安装插件」里粘贴 `https://github.com/suiducrossing/ekko-studio-plugin-skill-router`，勾选信任，点「安装」，再点「启用」。
>
> English: [README.en.md](./README.en.md)

## 它解决什么问题

在 Ekko Studio 里同时开多个 Coding Agent，技能目录很快会乱成一锅粥：

- **每个 Agent 各管各的目录**：Hermes 读 `~/.hermes/skills`（命名 Profile 读 `~/.hermes/profiles/<profile>/skills`），Antigravity / Codex / Cursor / OpenCode 读各自目录加 `~/.agents/skills`，Claude Code 只读 `~/.claude/skills` 不读 `~/.agents/skills`。手动复制会导致同一份 `SKILL.md` 到处漂移、改一处忘三处。
- **内置技能泛滥污染上下文**：Hermes 自带上百个官方技能，Codex 有 `.system`，Antigravity 有 `builtin`。如果简单粗暴地把整个目录互链，所有 Agent 的上下文会被大量无关内置技能撑爆。
- **多 Profile 与全局目录天然不对称**：Ekko Studio 中，**只有 Hermes 的技能按 Profile 隔离**，其余所有 Coding Agent 的技能目录在宿主机上都是**全 Profile 全局共享**的。如果两个 Profile 里有同名技能，手工建链极易互相静默覆盖或误删。
- **新装技能忘了分发、旧软链断了没人修**：装了一个新技能或者删了一个目录后，另一端留下悬空断链，直到对话出错才发现。

Skill Router 把这几件事收进 Studio 主侧栏的一块管理台：

- **单一实体源 + 软链分发**：坚持以当前 Profile 的 Hermes Skills 作为唯一实体源，只维护受管软链（Windows 下使用目录联接 `junction`，无需管理员权限），**绝不自动移动或删除任何物理目录**。
- **自动屏蔽官方内置技能**：自动识别 Hermes / Studio 官方内置技能（`.bundled_manifest`、`.webui-managed-skills.json`、`$HERMES_HOME/hermes-agent/{skills,optional-skills}`、`author: Hermes Agent`），默认保持仅 Hermes 可见并在列表隐藏（随时可点「显示官方内置」展开）；自动跳过 Codex `.system`、Antigravity `builtin` 及隐藏目录。
- **多 Agent 自动探测 + 紧凑图标矩阵**：自动探测本机已安装的 Agent（Hermes、Antigravity、Codex、Claude Code、Cursor、OpenCode）；最左侧为「跨端共享（`~/.agents/skills`）」，对不读 `~/.agents/skills` 的 Claude Code 自动补建 `~/.claude/skills/<name>` 直链，对原生读取 `~/.agents/skills` 的端自动清理冗余重复链；支持行首多选批量切换。
- **原生跟随 Studio 多 Profile + 跨 Profile 冲突保护**：自动跟随当前会话的 `run.identity.profile` 切换 Hermes 源目录，各 Profile 的覆写与待审队列彼此隔离；如果 `~/.agents/skills/<name>` 已被另一个 Profile（例如 `default`）共享占用，绝不静默覆盖或误删，而是标出归属并由你二次确认是否接管。
- **三层自动分类**：① 手动覆写 / `SKILL.md` frontmatter 声明 `scope:`（最高优先级，零 Token）→ ② 本地确定性正则规则（零 Token）→ ③ 可选 Studio 轻量模型分类（按内容 SHA-256 缓存，高置信度自动建链，低置信度进待审核队列）。
- **对话里也能直接查和同步**：自动注册 MCP 工具（`ekko-studio-plugins` 上的 `list`、`scan`、`set_scope`、`reconcile`）和聊天命令（`/skill-router:status`、`/skill-router:sync`、`/skill-router:set`），并监听 `chat.run.completed` 防抖巡检 + 定时兜底扫描。

## 装之前需要什么

| 条件 | 说明 |
| --- | --- |
| Ekko Studio（`hermes-web-ui`） | 基于官方 Plugin SDK `apiVersion: 1` 开发并在 `0.8.39` 实测通过 |
| Studio **超级管理员**账号 | 只有超级管理员能安装、启用和卸载插件 |
| 运行 Studio 的 Node.js **≥ 20** | 零第三方构建依赖，纯 ESM 运行（CI 在 Node 24 验证） |
| 操作系统 | 支持 Linux、WSL2、macOS、Windows（Windows 使用目录 `junction`，无需管理员权限） |
| Hermes Skills 目录 | 默认 `$HERMES_HOME/skills`（`~/.hermes/skills`），命名 Profile 自动定位至 `$HERMES_HOME/profiles/<profile>/skills` |

> **权限说明**：插件在 `plugin.json` 中声明了 `ui`、`api.read`、`tools`、`commands`、`events`、`actions`、`scheduler`、`models` 权限。Studio 的权限声明用于约束可调用的宿主接口，**并非操作系统级沙箱**——插件后端与 Ekko Studio 运行在同一个系统账号下，并对本机技能目录执行软链读写。请仅安装你信任来源的插件。

## 怎么装

1. 用超级管理员登录 Ekko Studio，点击左侧导航「插件中心（Plugins）→ 安装插件（Install）」。
2. 粘贴本仓库地址：

   ```text
   https://github.com/suiducrossing/ekko-studio-plugin-skill-router
   ```

   勾选信任确认，点击「安装」，再点击「启用」。
3. 打开左侧主导航栏里的 **技能分流（Skill Router）** 页面（`skills` 图标；若未显示可在「导航栏设置」中勾选固定）。

> **Studio 安装器补充说明**：
> - 直接粘贴仓库根 URL 即可，**不要带 `/tree/main` 或 `/blob/...` 子路径**；Studio 会自动锁定默认分支当前提交，后续更新在插件卡片点击「升级」。
> - 本插件零构建步骤，仓库内直接包含完整的 `server.mjs` 与 `client.mjs`，安装后无需运行构建脚本。
> - 也支持本地开发链接安装：`git clone` 后在插件中心填写服务端本机绝对路径，或运行 `ekko-studio plugins link /absolute/path/to/ekko-studio-plugin-skill-router`。

## 首次使用与配置说明

### 1. 首次运行基线保护（重要）

安装启用后第一次打开页面时，插件处于**未初始化基线（`initialized: false`）**状态：
- 此时后台事件和定时任务全部强制只跑 **Dry-Run（只读预览，不改磁盘）**。
- 先在「同步预览」页检查所有计划的软链增删操作，确认无误后再点 **「确认初始化并迁移」**。
- 历史已经存在的 Hermes 技能会被锁定为存量基线（保持仅 Hermes 可见），不会被误发给分类模型或推向其他 Agent。

### 2. 给新 Skill 声明作用域（推荐做法）

新建技能时，直接在 `SKILL.md` 顶部的 YAML frontmatter 中写一行 `scope:`，即可零 Token、100% 精准分流：

```yaml
---
name: my-shared-skill
description: 团队通用的排障与部署清单
scope: shared   # 可选: shared | hermes | agy | codex | claude | cursor | opencode | ignore
---
```

也支持数组写法 `agents: [hermes, codex, antigravity]`（指定 2 个及以上会自动映射为 `shared`，单个映射为对应端）。

### 3. 规则、目标 Agent 与模型分类设置

在页面的「规则与模型」标签页中可配置：
- **启用的目标 Agent**：全不勾选表示自动探测本机已安装的 Agent 目录；也可手动勾选固定展示的列。
- **新技能自动落地策略**：默认 `高置信度 / 命中规则自动建软链，其余进审核队列`，也可设为 `全部新技能先进入待审核队列`。
- **本地确定性规则**：支持按技能名（`name`）、相对路径（`path`）或内容（`content`）做正则匹配（零 Token 优先命中）。
- **可选 Studio 模型分类**：默认关闭；开启后点击「选择模型」调用 Studio 原生模型选择器（无需在插件里填任何 API Key），仅对未命中规则的新技能做一次分类并按 `SKILL.md` 的 SHA-256 永久缓存结果。

### 4. 对话中的 MCP 工具与聊天命令

- **MCP 工具**（挂载在 `ekko-studio-plugins`，注意 Studio MCP 会把工具名中的 `_` 转义为 `_u`）：
  - `skill-router__list`：按 `scope` / `status` / `query` 列出当前 Profile 技能与同步状态
  - `skill-router__scan`：只读 Dry-Run 扫描并预览计划操作
  - `skill-router__set_uscope`（源码名 `set_scope`）：设置单个技能作用域（支持 `force: true` 接管跨 Profile 冲突链）
  - `skill-router__reconcile`：执行分类与安全软链同步（首次迁移传 `initializeBaseline: true`）
- **聊天命令**：
  - `/skill-router:status`
  - `/skill-router:sync` / `/skill-router:sync dry-run` / `/skill-router:sync init`
  - `/skill-router:set <skillName> <shared|hermes|agy|codex|claude|cursor|opencode|ignore>`

## 常见问题与可能存在的问题

| 现象 / 潜在问题 | 原因 | 怎么办 |
| --- | --- | --- |
| 切换 Studio Profile 后，为什么 Coding Agent 里还是能看到 `default` 共享的技能？ | 这是 Ekko Studio 自身机制：只有 Hermes 技能按 Profile 隔离，所有 Coding Agent 均读取宿主机全局 `~/.agents/skills` 等目录 | 这是预期行为。只希望某个 Profile 独享的技能请保持为「仅 Hermes」，不要设为「跨端共享」 |
| 提示 `CONFLICT`：“目标共享软链已被 Hermes Profile X 占用” | 两个 Profile 里存在同名技能，且另一个 Profile 已经把该名称共享到 `~/.agents/skills` | 插件为防静默覆盖主动跳过。如需改用当前 Profile 的副本，点击该行旁边的「确认接管共享源」并二次确认即可 |
| 提示 `CONFLICT`：“目标路径存在非托管物理目录” | `~/.agents/skills` 或某 Agent 目录下已有真实文件夹（非软链） | 插件绝不自动删物理目录以防数据丢失。请先手动比对并移走多余的物理目录，再点「立即同步」 |
| 新安装的技能在列表里看不到，或被隐藏了 | 如果技能属于 Hermes / Studio 官方内置清单或 `author: Hermes Agent`，默认会被折叠隐藏 | 点击筛选栏的「显示官方内置」即可展开，并可手动将其设为共享 |
| 在 Studio 里启用了某 Coding Agent 但列表没出现对应列 | 该 Agent 对应的宿主机目录（如 `~/.cursor`、`~/.claude`）尚未创建 | 在「规则与模型」中手动勾选该 Agent，或先启动一次对应 CLI 生成其配置目录 |
| Windows 下是否需要管理员权限？ | Windows 创建普通符号链接需要管理员/开发者模式 | 插件在 `win32` 下自动改用目录联接（`junction`），普通用户权限即可正常同步 |
| 安装时报错 `API Error 400` / `422` | 粘贴了带 `/tree/main` 的子路径，或服务端无法访问 `api.github.com` | 只填仓库根地址 `https://github.com/suiducrossing/ekko-studio-plugin-skill-router`；离线环境可改用服务端本机绝对目录安装 |

## 安全与隐私

- **零破坏文件系统边界**：插件只创建、修复或移除自己管理的符号链接/目录联接，**绝不移动、覆盖或删除任何物理技能目录**，也不删除指向非受管外部目标的第三方软链。
- **不保存任何密钥**：如果启用了可选的 Studio LLM 分类器，推理完全通过 Studio 宿主接口 `ctx.host.models.respond` 完成，插件只存 `{ provider, model }` 引用，不接触、不存储模型 API Key 或登录令牌。
- **零遥测、纯本地运行**：除你主动开启可选模型分类时调用 Studio 宿主模型接口外，插件不发起任何外部网络请求，不向作者或任何第三方上报技能列表、路径或文件内容。
- **隔离运行环境 `HOME` 防护**：在 Ekko Studio 隔离的 Coding Agent 运行目录中自动识别真实用户主目录（回退至 `os.userInfo().homedir`），避免误扫临时沙盒目录。
- **按 Profile 隔离存储**：全局配置保存在 `ctx.state.plugin` 的 `config` 键，`default` Profile 状态存于 `state`，其余命名 Profile 独立存于 `profile:<name>`。完整接口与存储契约见 [contracts/plugin.json](./contracts/plugin.json) 与 [docs/CONTRACTS.md](./docs/CONTRACTS.md)。

## 许可与开发验证

- 业务代码采用 [MIT License](./LICENSE)；随附 Ekko Studio Plugin SDK 保留其原始 [MIT 许可](./sdk/LICENSE) 与 [署名声明](./sdk/NOTICE)。

```bash
npm run harness:check  # 检查 manifest、契约与文档一致性
npm test               # 运行全量隔离单元测试（node --test）
npm run prepack        # 完整发布前校验
```

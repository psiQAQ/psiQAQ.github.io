---
title: "Codex：OpenAI 编程智能体"
permalink: agents/codex-guide
aliases: [agents/codex/index]
type: garden-note
maturity: evergreen
visibility: public
publish_ready: true
---

# Codex 指南

Codex CLI 是 OpenAI 的本地终端代码智能体，会在当前目录读取、修改、运行代码；[ChatGPT Plus、Pro、Business、Edu、Enterprise 计划包含 Codex][3]。首次运行 `codex` 会提示登录 ChatGPT 账号或使用 API key。

## 安装建议

### 桌面端（APP）版本安装

Windows 用户推荐优先通过 Microsoft Store 安装 Codex 桌面版。

### 命令行（CLI）版本安装

Codex CLI 安装命令合集（Windows / macOS / Linux / WSL）

```bash
# Windows
# PowerShell 官方脚本：最官方但依赖外网；通常需要代理
powershell -ExecutionPolicy ByPass -c "irm https://chatgpt.com/codex/install.ps1 | iex"
# winget：Windows 原生最稳方案；一般不需要代理但受网络影响
winget install -e --id OpenAI.Codex
# npm：跨平台开发方式；需要 Node 且通常需要代理
npm install -g @openai/codex

# macOS
# brew：最稳定 mac 安装方式；可能需要代理访问 GitHub
brew install --cask codex
# 官方脚本：最新版本但依赖外网；通常需要代理
curl -fsSL https://chatgpt.com/codex/install.sh | sh

# Linux / WSL
# 官方脚本：最简单方式；依赖 GitHub/OpenAI，通常需要代理
curl -fsSL https://chatgpt.com/codex/install.sh | sh
# npm：开发者常用方式；需 Node 环境且通常需要代理
npm install -g @openai/codex

# 验证（全平台）
codex --version && codex
```

## 代理配置

通过配置环境变量的方式，让 Codex 访问 GPT 模型时使用本地代理。

分为两类：

- **终端环境变量**：Codex CLI 启动时继承终端里的变量。PowerShell 的 `$env:` 和 Bash 的 `export` 用于当前终端；Windows 的 `setx`（不带 `/m`）把变量保存到当前用户的环境，供新开的终端读取。
- **Codex 主目录的 `.env`**：以 [Codex CLI 0.172.0](https://github.com/openai/codex/blob/rust-v0.172.0/codex-rs/arg0/src/lib.rs#L251-L284) 为例，CLI 先继承终端环境，再读取该文件。两处设置了同一个代理变量时，`.env` 中成功解析的值覆盖继承值；文件里没写的变量继续沿用终端值。例如，终端的 `HTTPS_PROXY` 用 `10809`，`.env` 里的同名变量用 `7890`，Codex 启动后的变量值就是 `7890`。

### 方式一：.env 文件（推荐）

下面分别给出 Windows 和 macOS / Linux / WSL 的配置方式。代理端口以 `7890` 为例，请按实际端口修改。默认使用 `~/.codex/.env`；如果设置了有效的 `CODEX_HOME`，则使用该目录里的 `.env`。**已有文件时只改对应的代理行，其余配置原样保留。**

```powershell
# Windows（PowerShell）
$codexHome = if ($env:CODEX_HOME) { $env:CODEX_HOME } else { Join-Path $env:USERPROFILE '.codex' }
New-Item -ItemType Directory -Force $codexHome | Out-Null
$envFile = Join-Path $codexHome '.env'

# 只在文件不存在时写入；已有文件则打开后手动更新对应行
if (-not (Test-Path -LiteralPath $envFile)) {
    @'
HTTP_PROXY=http://127.0.0.1:7890
HTTPS_PROXY=http://127.0.0.1:7890
ALL_PROXY=http://127.0.0.1:7890
NO_PROXY=localhost,127.0.0.1,192.168.0.0/16,10.0.0.0/8,::1
'@ | Set-Content -LiteralPath $envFile -Encoding ascii
}
notepad $envFile
```

```bash
# macOS / Linux / WSL（Bash）
codex_home="${CODEX_HOME:-$HOME/.codex}"
mkdir -p "$codex_home"

# 只在文件不存在时写入；noclobber 防止覆盖现有文件
if [ ! -e "$codex_home/.env" ]; then
    (set -C; cat > "$codex_home/.env" <<'EOF'
HTTP_PROXY=http://127.0.0.1:7890
HTTPS_PROXY=http://127.0.0.1:7890
ALL_PROXY=http://127.0.0.1:7890
NO_PROXY=localhost,127.0.0.1,192.168.0.0/16,10.0.0.0/8,::1
EOF
    )
fi
nano "$codex_home/.env"
```

保存后重新启动 Codex CLI。`HTTPS_PROXY` 指定 HTTPS 请求使用的代理入口；本地代理入口使用 HTTP 时，地址仍写 `http://`。`NO_PROXY` 用于填写希望直连的地址，示例里的网段可按需调整。若从 WSL 使用 Windows 上的代理，先确认 WSL 能连到所填地址和端口。

### 方式二：环境变量

下面分别给出 Windows 和 macOS / Linux / WSL 的配置方式。代理端口以 `7890` 为例，请换成代理软件实际监听的 HTTP 或混合端口。设置后，从相应终端启动 Codex CLI。

#### Windows（PowerShell）

用 `setx` 将四个代理变量保存到当前 Windows 用户的环境：

```powershell
setx HTTP_PROXY http://127.0.0.1:7890
setx HTTPS_PROXY http://127.0.0.1:7890
setx ALL_PROXY http://127.0.0.1:7890
setx NO_PROXY "localhost,127.0.0.1,192.168.0.0/16,10.0.0.0/8,::1"
```

运行后新开一个终端，再启动 Codex。若只想在当前 PowerShell 临时测试，把对应的值直接赋给 `$env:` 变量，例如 `$env:HTTPS_PROXY = "http://127.0.0.1:7890"`，然后在同一个终端启动 Codex。

在 PowerShell 里检查当前终端的四个值：

```powershell
echo $env:HTTP_PROXY
echo $env:HTTPS_PROXY
echo $env:ALL_PROXY
echo $env:NO_PROXY
```

#### macOS / Linux / WSL（Bash 或 Zsh）

用 `export` 为当前终端及之后从这个终端启动的程序设置四个代理变量：

```bash
export HTTP_PROXY='http://127.0.0.1:7890'
export HTTPS_PROXY='http://127.0.0.1:7890'
export ALL_PROXY='http://127.0.0.1:7890'
export NO_PROXY='localhost,127.0.0.1,192.168.0.0/16,10.0.0.0/8,::1'
```

如果希望新开的终端也自动加载这些设置，把上面四行加入对应 shell 的启动文件：Zsh 用 `~/.zshrc`；交互式非登录 Bash 用 `~/.bashrc`；若终端启动的是 Bash 登录 shell，则编辑它已读取的登录配置文件，例如 `~/.bash_profile`，或让登录配置加载 `~/.bashrc`。如果文件里已有对应的代理设置，只更新那几行。保存后新开终端，或在当前终端执行 `source ~/.zshrc`、`source ~/.bashrc` 等命令，加载刚编辑的文件。

在 Bash 或 Zsh 里检查当前终端的四个值：

```bash
printf 'HTTP_PROXY=%s\nHTTPS_PROXY=%s\nALL_PROXY=%s\nNO_PROXY=%s\n' \
  "$HTTP_PROXY" "$HTTPS_PROXY" "$ALL_PROXY" "$NO_PROXY"
```

如果在 WSL 里连接 Windows 上的代理，先确认 WSL 能连到填写的地址和端口。

**排查端口冲突：**以上命令显示的是当前终端传给 Codex 的初始值。如果 Codex 主目录的 `.env` 里也设置了同名代理变量，Codex CLI 0.172.0 启动时会用文件里的值覆盖它。临时切换端口时，记得同时检查 `.env` 中对应的行。

#### 取消代理环境变量

**Windows：**如果之前用 `setx` 设置了这些值，可以在系统的「环境变量」窗口里删除对应的用户变量，或执行：

```powershell
# 删除用户环境变量，只执行你要清理的项
reg delete HKCU\Environment /v HTTP_PROXY /f
reg delete HKCU\Environment /v HTTPS_PROXY /f
reg delete HKCU\Environment /v ALL_PROXY /f
reg delete HKCU\Environment /v NO_PROXY /f
```

删除后重新打开终端。若只想清除当前 PowerShell 会话里的设置，可以执行 `Remove-Item Env:HTTP_PROXY, Env:HTTPS_PROXY, Env:ALL_PROXY, Env:NO_PROXY -ErrorAction SilentlyContinue`。

**macOS / Linux / WSL：**在当前 Bash 或 Zsh 中执行：

```bash
unset HTTP_PROXY HTTPS_PROXY ALL_PROXY NO_PROXY
```

如果之前把 `export` 写进了 shell 启动文件，也把文件中的对应行删掉，再重新打开终端。若 Codex 主目录的 `.env` 里还有这些键，按需删除对应行，再重新启动 Codex。

## 全局指令

Codex 读取适用的 AGENTS.md，并按用户级、项目级和更具体的目录级规则组成加载链。用户级目录默认是 ~/.codex；设置 CODEX_HOME 时以该目录为准。当前共享模板与它的选择依据分别见：

- [共享全局指令模板](./prompt/AGENTS.md)
- [全局指令演进记录](./prompt/Global-Agent-Instructions-revolution.md)

常见安装位置如下：

| 类型 | 推荐位置 | 作用 |
| ------- | ---------------------------------------- | ----------- |
| 用户级全局指令 | %USERPROFILE%\.codex\AGENTS.md（或 CODEX_HOME\AGENTS.md） | 对所有项目生效 |
| 项目级指令 | 项目根目录下的 AGENTS.md | 只对当前项目生效 |
| 子目录局部指令 | 子目录下的 AGENTS.md 或 AGENTS.override.md | 对特定模块或子项目生效 |

下载共享模板后，可以复制到用户级目录：

```powershell
# Windows（PowerShell）
New-Item -ItemType Directory -Force "$env:USERPROFILE\.codex" | Out-Null
Copy-Item .\AGENTS.md "$env:USERPROFILE\.codex\AGENTS.md"
```

```bash
# macOS / Linux / WSL
mkdir -p ~/.codex
cp AGENTS.md ~/.codex/AGENTS.md
```

也可以将 [AGENTS.md][2] 放在项目根目录中，让 Codex 针对当前项目加载专门规则。复制完成后，在 Codex 中确认当前会话读取了哪些 AGENTS.md 文件；随后在目标目录执行一个简单任务，检查输出或文件变化是否符合这条规则。Codex 应用也支持用 /init 为当前项目生成 AGENTS.md 脚手架。

Windows PowerShell A/B 实验、适用范围和保留规则见[全局指令演进记录](./prompt/Global-Agent-Instructions-revolution.md#Windows%20PowerShell%20A/B%20实验)。

## 配置文件

在 Windows 中，Codex 的用户级配置文件位于（参考 [Config basics][1]）：

```text
%USERPROFILE%\.codex\config.toml
```

在 macOS / Linux 中，对应路径为：

```text
~/.codex/config.toml
```

项目级配置可以放在项目目录下：

```text
.codex/config.toml
```

用户级配置适合放通用偏好，例如默认模型、代理、功能开关、MCP 配置等；项目级配置适合放当前仓库专用设置。

### 示例配置

```toml
[features]
js_repl = false
memories = true
remote_connections = true
network_proxy = true
default_mode_request_user_input = true
```

其中：

| 配置项 | 作用 |
| -------------------- | -------------------- |
| `js_repl` | 是否启用 JavaScript REPL |
| `memories` | 是否启用记忆相关能力 |
| `remote_connections` | 是否启用远程连接能力 |
| `default_mode_request_user_input` | 是否允许非 Plan（Default）模式使用 `request_user_input` 提供结构化选项 |
| `network_proxy` | 是否启用网络代理相关能力 |

在非 Plan（Default）模式下，`default_mode_request_user_input = true` 允许 Codex 在需要用户作出实质选择时通过 `request_user_input` 提供结构化选项。具体何时提问、如何组织选项，遵循 [`AGENTS.md` 的 User Interaction 部分](./prompt/AGENTS.md#User%20Interaction)；能够根据现有信息或低风险默认值继续时，不应仅为提供选项而提问。

## 手机远程连接

Windows / macOS 下的 Codex 桌面版可配合手机端 ChatGPT App 使用远程连接能力。

一般流程是：

1. 在 Codex 桌面版中开启远程连接相关功能；
2. 确保 ChatGPT 手机端登录同一个账号；
3. 按桌面端提示完成连接；
4. 在手机端查看或控制 Codex 会话。

如果连接失败，优先检查：

- Codex 桌面版是否为最新版本；
- ChatGPT 手机端是否为最新版本；
- 两端是否登录同一个账号；
- 本地网络或代理是否拦截连接；
- `config.toml` 中是否启用了 `remote_connections`。

参考📺[2026 最新｜Codex 手机远程连接 + 代理配置保姆级教程](https://www.bilibili.com/video/BV1bXEA6uEbn/)

[1]: https://developers.openai.com/codex/config-basic "Config basics – Codex | OpenAI Developers"
[2]: https://developers.openai.com/codex/guides/agents-md "Custom instructions with AGENTS.md – Codex | OpenAI Developers"
[3]: https://help.openai.com/zh-hans-cn/articles/11369540-using-codex-with-your-chatgpt-plan "在你的 ChatGPT 套餐中使用 Codex | OpenAI Help Center"

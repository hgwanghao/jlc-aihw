# 嘉立创EDA AI 生态热身赛 · 参赛项目

> 参赛话题：`#嘉立创EDA AI生态热身赛`
> 赛事：AI驱动硬件开发工具生态热身赛（嘉立创EDA）
> 赛期：2026-12-03 ~ 2027-02-12

## 1. 项目简介

| 项 | 内容 |
| --- | --- |
| 赛道 | 待定（AI Agent 赛道 / 工具生态 赛道，二选一） |
| 目标用户 | 待立项确定 |
| 使用场景 | 待立项确定 |
| 解决的问题 | 待立项确定 |
| 技术底座 | 嘉立创EDA 专业版 CLI（`lceda-pro`）+ `.eprj3` 工程文件 |

> 立项书见 [docs/00-立项书.md](docs/00-立项书.md)。

## 2. 目标验收表

| 编号 | 目标 | 验收方式 | 状态 |
| --- | --- | --- | --- |
| G1 | 真实接入嘉立创EDA CLI / `.eprj3`，非预设假结果 | 演示命令可从空目录复现 | 未开始 |
| G2 | 端到端跑通至少 3 个可运行测试案例 | `tests/` 下逐条命令可执行并给出预期结果 | 未开始 |
| G3 | 关键产物可核验（Gerber / BOM / 坐标 / DRC 报告） | 产物文件存在且非空，DRC 0 错误 | 未开始 |
| G4 | 同一版本横向实测多家模型厂商 | 每厂商记录模型名、版本、命令、预期结果 | 未开始 |
| G5 | 演示视频 + README 话题齐全 | 视频可访问，README 与视频简介均含话题 | 未开始 |

## 3. 环境要求

- **嘉立创EDA 专业版桌面客户端 ≥ 4.1.70**（本机实测 4.1.123，CLI 已内置）
  - 注意：只有专业版**桌面客户端**带 CLI，网页版不支持
  - Windows 默认安装路径：`D:\Program Files\嘉立创\lceda-pro\lceda-pro.exe`
- Git ≥ 2.x
- AI Agent（Claude Code / Codex CLI / DeepSeek Harness / WorkBuddy 等任选）
- 工程目录必须是**短的纯英文路径**，不要中文、不要空格

## 4. 安装

1. 安装嘉立创EDA 专业版桌面客户端：<https://lceda.cn/page/download>
2. 确认 CLI 可用：

```powershell
# PowerShell 无法捕获该程序 stdout，必须管道或重定向
& "D:\Program Files\嘉立创\lceda-pro\lceda-pro.exe" --help | Out-String
```

3. 确认桥接端点：

```powershell
& "D:\Program Files\嘉立创\lceda-pro\lceda-pro.exe" doctor | Out-String
# 期望：{"ok":true,"value":{"connected":true,...}}
# connected:false 表示编辑器没开，先手动启动嘉立创EDA
```

## 5. 运行

待立项后补充。（格式：一条命令 + 预期输出）

## 6. 测试案例（≥3）

见 [tests/README.md](tests/README.md)。每个案例需写明：安装步骤、运行命令、预期结果。

## 7. 目录结构

```
.
├── README.md
├── docs/                    # 立项、环境、验收、决策记录
├── tests/                   # 可运行测试案例（赛事要求 ≥3 个）
├── src/                     # 实现代码（立项后填充）
└── artifacts/              # 运行产物（Gerber/BOM/DRC 报告等，不入库大文件）
```

## 8. 开发记录

真实、连续的 commit 记录即为开发记录，从项目立项当天开始，不做事后补提交。

| 日期 | 里程碑 |
| --- | --- |
| 2026-12-04 | 仓库初始化；完成环境勘测与工具链验证；建立公开仓库并推送 |

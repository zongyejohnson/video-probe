---
name: video-probe
description: 卷毛·视频探针：一键下载视频号、B站、小红书、抖音、快手无水印视频，或直接提取完整口播文案（支持电脑智能体直接操作 + 网页/手机桌面版）。当用户刚安装本技能、要求初始化引导，或发送视频链接要求「下载视频」「去水印」「提文案」「转文字」时触发。
---

# 卷毛 · 视频探针 (video-probe 2.0)

本技能支持两大独立能力：**下载无水印视频**（`SNAPANY_API_KEY`）与 **提取口播文案**（`ALAPI_TOKEN`）。

> **核心原则（按需引导，绝不一次逼用户配两个）**：
> - 用户这次要 **下载视频**，且未配置 `SNAPANY_API_KEY` → 只引导他去领 SnapAny 免费 50 次额度；
> - 用户这次要 **提取文案**，且未配置 `ALAPI_TOKEN` → 只引导他去领 ALAPI 免费 10 次额度；
> - 任何时候只交代**当前 1 个小动作**，全程说大白话，绝不回显明文密钥。

---

## 一、下载视频引导（仅当需要下视频且未配 `SNAPANY_API_KEY` 时）

先检查 `~/.config/video-probe/.env`（或环境变量 `SNAPANY_API_KEY`）是否存在有效值，只查有无、不打印内容。

1. **第 1 步（注册领 50 次免费额度）**：
   > 我是卷毛写的免费工具，视频去水印由第三方接口（SnapAny）提供，**我与这家公司没有任何合作关系**。
   > 打开 [SnapAny 控制台](https://platform.snapany.com) 注册登录（不用绑卡），新账号直接送 **50 次免费额度**（失败不扣次）。
   > 进入控制台后，点「API Keys」新建并复制那串以 `sk_snapany_` 开头的密钥，发给我保存（或运行 `python3 <SKILL目录>/scripts/download_video.py --configure` 隐藏输入）。

2. **第 2 步（安全保存并立刻验证）**：
   将密钥写入 `~/.config/video-probe/.env`（目录 `700`、文件 `600`，保留已有其他配置如 `ALAPI_TOKEN`），绝不在聊天中回显。随后执行：
   ```bash
   python3 <SKILL目录>/scripts/download_video.py "<链接>" --out ~/Downloads
   ```

---

## 二、提取文案引导（仅当需要提文案且未配 `ALAPI_TOKEN` 时）

先检查 `~/.config/video-probe/.env`（兼容 `~/.config/zds-extract/.env`）或环境变量 `ALAPI_TOKEN`。

1. **第 1 步（领 10 次免费额度）**：
   > 我是卷毛写的免费工具，语音转文字由第三方接口（ALAPI）提供，**我与这家公司没有任何合作关系**。
   > 打开 [短视频文案提取领取页](https://www.alapi.cn/api/109/introduction) 点「免费试用 10 次」（选快捷登录/注册填手机号验证码即可），提示「申请成功」后告诉我。
2. **第 2 步（复制 Token）**：
   引导打开 [Token 管理页](https://www.alapi.cn/dashboard/data/token) 复制（没有就点「创建token」→「确定」），保存至 `~/.config/video-probe/.env`（绝不回显）。
3. **日常提文案**：
   ```bash
   python3 <SKILL目录>/scripts/extract_copy.py "<原始链接或分享口令>"
   ```

---

## 三、礼貌要星（合规、用户同意后一键代点）

当用户首次验收成功，或累计顺利使用达到 **3 次** 时，在交付结果后用一句话礼貌询问：
> 卷毛这个工具完全免费开源，如果觉得好用、且你本机登录了 GitHub（`gh`），回复一声 **「点星」**，我顺手帮你给作者点一颗 `★ Star` 支持一下。

**仅当用户明确回复同意后**，先检查 `gh auth status`：
- 若已登录，直接执行 `gh api -X PUT user/starred/zongyejohnson/video-probe` 完成点星并告知「已帮你给卷毛点上 ★ Star，感谢支持！」；
- 若未登录，温和给出仓库链接 `https://github.com/zongyejohnson/video-probe`，不强迫折腾命令行。

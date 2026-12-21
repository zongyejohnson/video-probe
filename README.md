# 卷毛 · 视频探针 (Video Probe 2.0)

丢一条视频链接，**一键下载无水印原片**，或 **十秒提取完整口播文案**（支持电脑智能体 + 网页端 + 手机桌面独立图标）。

![卷毛 · 视频探针 界面预览](./assets/preview.jpg)

## 核心功能

- **全平台支持**：支持 **微信视频号**、**B站**、**小红书**、**抖音**、**快手**（下载功能还兼容 YouTube、X、Instagram 等 1000+ 平台）。
- **双通道独立使用 + 明显双向接力**：
  - **下载视频（CH-01）**：无水印 MP4 原片、多清晰度切换（原画 / 1080p / 720p / 标清）、保存封面、抖音纯 MP3 音频、小红书无水印原图。结果页带明显按钮「顺手提取口播文案 →」。
  - **提取文案（CH-02）**：不下载视频、不占空间，云端直接提取带标点口播全文与时间轴，支持导出 Markdown。结果页带明显按钮「顺手下载无水印原片 →」。
- **按需极简配置，互不捆绑**：
  - 第一次点进「下载视频」，只引导领取 **SnapAny 免费 50 次额度**（`sk_snapany_...`，不绑卡、失败不扣次）；
  - 第一次点进「提取文案」，只引导领取 **ALAPI 免费 10 次额度**。
  - 所有 Key 与历史记录均只保存在当前设备本地，绝不上传或串账。

## 一键安装 AI 智能体技能（复制下面这句发给你的 AI）

不管你用的是 Claude Code、Codex、Cursor 还是 Antigravity，不用折腾命令行，直接复制下面这句话发给它：

```text
请运行 npx -y skills add zongyejohnson/video-probe -g -y 安装视频探针技能（若无 npx 则直接拉取该仓库），然后立即读取它的 SKILL.md，按里面的按需引导模式带我配置到能用。
```

---

## 在线版与部署说明

- 在线版：`https://zongyejohnson.github.io/video-probe/`
- 本地开发 / 预览（自带静态托管与 `/api/proxy` 无状态代理）：
  ```bash
  python3 scripts/local_server.py --port 8788
  ```
- 腾讯云 SCF 复用更新：直接将 [`serverless/tencent-scf-index.js`](./serverless/tencent-scf-index.js) 覆盖部署到现有云函数即可，同时支撑小红书标清解析（`GET`）与 SnapAny 无状态转发（`POST`），大视频文件全部由用户浏览器直连源站下载，**云函数不走视频流量**。
- 开源协议：[MIT](./LICENSE) © 卷毛 (zongyejohnson)

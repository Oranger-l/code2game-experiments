# Code2Game Experiment Atlas

独立的实验展示仓库：图片、短视频、独立 HTML 可视化和标量指标。项目源码、模型、数据集和完整日志不进入此仓库。

用户已决定公开展示仓库，使用 GitHub Pages。目标网址 https://oranger-l.github.io/code2game-experiments/；公开设置及 Pages 启用须按 [HOSTING.md](HOSTING.md) 完成并核验。服务器 Agent 从 [SERVER_AGENT.md](SERVER_AGENT.md) 开始。实际部署状态以 site.json 为准。

## 一次性设置

1. 按 HOSTING.md 将展示仓库设为 public，再在 Settings → Pages → Deploy from a branch → `main` → `/docs` → Save。
2. 私有仓库需支持 Pages 的付费计划；普通 Pages 网站仍公开可访问。免费账号可使用公开的展示仓库。
3. NRT 使用本仓库专属的 SSH deploy key，添加到 Settings → Deploy keys，勾选 Allow write access。不要复用共享账号中其他人的 GitHub 凭据。
4. 克隆到 `/home/hcai/workspace/code/hc/code2game-experiments`，设置仓库级 `core.sshCommand` 使用专属 key、校验过的 known_hosts 和 `IdentitiesOnly=yes`、`ForwardAgent=no`、`StrictHostKeyChecking=yes`。私钥不复制出服务器。

## 发布一次实验

在仓库之外创建发布清单，例如 `/tmp/code2game-demo.local.json`：

```json
{
  "id": "20261212-scene-a-v1",
  "title": "Scene A · rollout comparison",
  "description": "说明方法、配置及观察到的结果；不要把演示结果写成尚未完成的评测结论。",
  "tags": ["rollout", "baseline"],
  "metrics": {"填写真实指标": "不要使用示例数值"},
  "public_release": true,
  "assets": [
    {"source": "/absolute/path/to/finished-preview.mp4", "label": "Rollout"},
    {"source": "/absolute/path/to/finished-comparison.png", "label": "Comparison"}
  ]
}
```

```bash
cd /home/hcai/workspace/code/hc/code2game-experiments
python3 tools/publish.py /tmp/code2game-demo.local.json
python3 tools/publish.py /tmp/code2game-demo.local.json --publish
```

第一条只校验，第二条加锁、拉取最新 main、复制明确列出的成果、更新索引、提交并推送。Pages 构建成功后网页更新。脚本输出链接不代表 Pages 已完成部署；确认网页和素材 HTTP 200 后再告知用户已上线。

## 媒体与容量

- 单文件不超过 25 MiB，`docs/` 总量不超过 750 MiB；这是本项目设置的保守预算，不是完整历史的存储额度。Git 历史仍会增长。
- 每次发布 1–20 个明确文件，不递归上传输出目录。图片支持 PNG/JPG/WebP/GIF，视频支持 MP4/WebM；HTML 应自包含并人工检查其嵌入内容和外部请求。
- 推荐 H.264/yuv420p MP4、720p 短视频；只浏览网页时下载播放所需媒体，不用先把成果同步到本地工程。
- 大量长视频应转对象存储；不要把 GitHub Pages 当训练数据仓库。不要自动清除原始结果或 checkpoint。
- 实验 ID 不可覆盖；对比版本创建新 ID。多个 agent 共用同一 checkout 会由文件锁串行发布。不同 checkout 推送冲突需先审查并 rebase，禁止 force push。
- 因磁盘配额或网络失败留下的未提交文件应由 agent 检查后恢复；不要 `git add .`，不要盲目 reset/clean。

本地预览：`python3 -m http.server 8877 --directory docs`。

详细服务器 Agent 约定见 [AGENTS.md](AGENTS.md) 和 [SERVER_AGENT.md](SERVER_AGENT.md)。

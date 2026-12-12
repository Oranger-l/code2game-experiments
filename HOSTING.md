# GitHub Pages 部署

用户最新决定：将 Oranger-l/code2game-experiments 改为公开仓库，使用 GitHub Pages；不再走 Cloudflare。可见性与 Pages 设置仍须实际核验，不把用户授权当作已完成。

## 一次性设置（仓库管理员）

1. https://github.com/Oranger-l/code2game-experiments/settings → Danger Zone → Change repository visibility → Make public，按 GitHub 提示完成确认。用户已明确授权此变更。
2. https://github.com/Oranger-l/code2game-experiments/settings/pages → Source: Deploy from a branch → Branch: main → Folder: /docs → Save。
3. 等待 Pages 构建成功，核验以下两个 URL 返回 HTTP 200，并确认内容是本项目而非错误页：
   - https://oranger-l.github.io/code2game-experiments/
   - https://oranger-l.github.io/code2game-experiments/data/experiments.json
4. 核验成功后再将 site.json 的 public_url 设置为 https://oranger-l.github.io/code2game-experiments/，hosting_status 设置为 live，并提交推送。检查新增素材也能访问。

专属 deploy key 只有 Git 仓库读写权限，不能修改仓库可见性或 Pages 设置。服务器上的 Agent 若没有仓库管理权限，应报告所需设置，不使用共享账号中其他人的 GitHub token。

## 日常发布

NRT Agent → tools/publish.py → git push main → GitHub Pages 自动部署 docs/ → 浏览器查看。无需将实验成果下载到 Mac。

部署入口是 SERVER_AGENT.md。不得上传源码、密钥、完整日志、checkpoint、原始数据集或未经授权的素材。仓库公开后历史记录也可见；目前建站内容是网站与发布文档，后续成果必须逐项检查。

官方说明：https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site

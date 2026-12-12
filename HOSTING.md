# 私有仓库的公开展示网站

当前状态：用户选择保留 private 仓库；GitHub Pages 设置提示升级套餐，因此 github.io 网站尚未上线。

推荐使用 Cloudflare Pages 的 Git 集成：支持 private GitHub 仓库，每次 push 自动部署。仓库仍私有，网站内容公开。只部署 `docs/`。

一次性设置：

1. 登录 https://dash.cloudflare.com/ ，进入 Workers & Pages，选择创建 **Pages** 项目（不是 Worker），Import an existing Git repository。
2. 连接 GitHub；只授权 `Oranger-l/code2game-experiments` 这个仓库。
3. 生产分支 `main`；Framework preset 为 `None`；Build command 留空；Build output directory 为 `docs`；Root directory 保持仓库根目录；不添加任何密钥或环境变量。
4. Save and Deploy。复制实际分配的 `https://....pages.dev` 地址，验证主页与 `data/experiments.json` 均可访问。
5. 把根目录 `site.json` 的 `public_url` 改为实际网站地址，`hosting_status` 改为 `live`，提交到 main。不得猜测域名或在部署成功前标记 live。

后续流程：NRT agent → Git push → Cloudflare 自动构建 → 浏览器查看。无须将实验文件下载到 Mac。

如果不使用 Cloudflare，也可以用任意支持私有 Git 仓库的静态托管平台，发布目录同为 `docs/`，无构建依赖。GitHub Pages 作为备选需升级账号或由用户决定公开仓库，agent 不自行更改仓库可见性。

官方配置说明：https://developers.cloudflare.com/pages/get-started/git-integration/

# 给服务器 Code2Game Agent

用户要求：后续 code2game 实验可视化直接从 NRT 推送到展示仓库，由静态托管平台发布，不经用户 Mac 中转。

仓库：`Oranger-l/code2game-experiments`。
服务器 checkout：`/home/hcai/workspace/code/hc/code2game-experiments`。
网站：读取根目录 `site.json` 的 `public_url`。当前尚未配置，不能声称网站已上线。用户保持仓库 private，GitHub Pages 提示升级；建议按 HOSTING.md 接入 Cloudflare Pages。

每批实验完成后：

1. 选择有代表性的短视频、对比图、必要的自包含 HTML、真实指标。不要扫描上传所有实验文件。
2. 检查内容是否适合公开，去掉内部路径、主机名、凭据、调试日志等。保持原始实验与 checkpoint 不变。
3. 写一个仓库外的 JSON 清单，按 README 的 schema 填写唯一 id、title、description、tags、metrics、assets；`source` 仅用于本地读取，不进入公开索引。
4. 在上述 checkout 运行 `python3 tools/publish.py /tmp/<run>.local.json`。成功后加 `--publish`。
5. 推送后，若 `public_url` 为空，只报告“已上传私有展示仓库，网站托管待设置”。若有实际网站 URL，等待部署、检查网站与新增素材 HTTP 200，再回报 `<public_url>/#<id>`。

如果部署 key 未授权、Pages 未开启或私有仓库套餐不支持，明确报告该阻塞，不切换到共享账号中其他人的凭据。不把 push 成功当成网站上线。

若 Git 推送冲突，保留本地 commit，检查远程变更再 rebase；索引中的其他实验不得丢失。若 EDQUOT，保留已成功的结果，报告失败文件路径，不自动删除其他实验。

HTML 在画廊里用 sandbox iframe 播放；不要依赖同源存储、cookie、父页面脚本或服务器接口。普通图片和短视频最稳妥。

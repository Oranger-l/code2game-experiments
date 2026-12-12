# 服务器 Agent 部署入口

这是 Code2Game 实验可视化发布的唯一入口说明。先读本文件，再读 AGENTS.md、README.md；第一次启用网站时同时读 HOSTING.md。

用户最新决定：展示仓库改为公开，使用 GitHub Pages；旧的“保持 private / 使用 Cloudflare”指示已被替代。操作前核验实际可见性和部署状态。

- 仓库：https://github.com/Oranger-l/code2game-experiments
- NRT checkout：/home/hcai/workspace/code/hc/code2game-experiments
- 目标网站：https://oranger-l.github.io/code2game-experiments/
- 实际网站状态：site.json；public_url 为空或 hosting_status 非 live 时，不宣称网站已上线。

## 先同步并检查

```bash
cd /home/hcai/workspace/code/hc/code2game-experiments
git status --short
# 工作区干净时执行；有修改先检查来源，不 reset/clean。
git pull --ff-only origin main
cat AGENTS.md HOSTING.md README.md
```

checkout 已配置本仓库专属 deploy key，私钥仅在 NRT，保持 ForwardAgent=no、StrictHostKeyChecking=yes。不要使用共享 hcai 中其他人的 GitHub 凭据。Deploy key 不能修改仓库设置，若仍为 private 或 Pages 未开启，按 HOSTING.md 报告需管理员完成的操作。

## 发布每批实验

1. 选择已完成、适合公开的短视频、对比图、自包含 HTML 和真实指标。检查内容与元数据，不递归上传整个实验目录。原始结果与 checkpoint 保持不变。
2. 在仓库外创建 JSON 清单，例如 /tmp/ue-scene-a-v1.local.json，使用 README.md 的 schema。id 带项目和实验前缀，禁止覆盖他人的 id。public_release=true 表示完成公开检查，不是绕过检查的开关。
3. 运行：

```bash
python3 tools/publish.py /tmp/ue-scene-a-v1.local.json
python3 tools/publish.py /tmp/ue-scene-a-v1.local.json --publish
```

4. 脚本会串行加锁、拉取 main、复制指定素材、更新索引、commit、push。多个 Agent 共用这个 checkout；不运行 git add .、force push，不覆盖其他实验。
5. 等 Pages 完成部署，检查主页、data/experiments.json 中本次 id 及新增素材 HTTP 200。只在验证成功后报告 <public_url>/#<id>。推送成功但 Pages 尚未开启时，明确区分“已上传仓库”和“已上线”。

## 故障处理

- Git 冲突：保留 commit，审查远程变更再 rebase，不丢弃其他 Agent 的结果。
- EDQUOT：报告具体失败文件路径，保留已成功保存的结果，不自动删除其他实验。
- 文件大于 25 MiB：先用获准资源转码/缩短展示片段；不得为可视化发布私自启动训练或占用计算节点。
- HTML 在 sandbox iframe 内展示，应自包含，不依赖内网服务、cookie、父页面脚本或本地文件路径。

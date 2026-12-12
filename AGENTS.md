# Code2Game 可视化发布约定

- 本仓库只存可公开的实验展示成果。即使仓库 private，普通 GitHub Pages 网站也可公开访问。
- 先读 README.md 和 SERVER_AGENT.md。只发布用户授权的 code2game 可视化，检查每个文件及文字元数据；`public_release: true` 表示完成了这次检查，不是绕过检查的开关。
- 禁止提交密钥、密码、环境文件、内部地址、绝对路径、完整聊天/日志、checkpoint、源码仓库、原始数据集和未授权素材。不要递归上传项目输出树。
- 只用专属 deploy key，不使用共享 hcai 账号里其他人的 GitHub credential helper/token。不开 agent forwarding，不关闭 host key 校验。
- 通过 tools/publish.py 发布；清单保存在仓库外。先校验再 --publish。不要 git add .、force push 或修改别人的实验。
- 没有跑过的指标不得填入；示例值不当成结果。保留方法、配置、对比条件与失败案例的真实说明。
- 不启动训练、不取消任务、不清理 checkpoint；发布是独立流程。转码须使用获准的计算资源。
- 每个 ID 不可覆盖，修改结果用新 ID。发布完成报告 Pages 链接和可访问状态，区分 push 成功与网页部署成功。

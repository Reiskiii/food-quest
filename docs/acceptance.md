# 验收与部署

| 验收项 | 方法 |
| --- | --- |
| 3D 场景与六站 | 在桌面浏览器逐一到达六站。用移动键走向岛台，验证角色沿边界滑动。右键拖动后重置镜头。 |
| 触屏可达性 | 触屏模式验证摇杆、画面拖动及家具靠近交互。 |
| 餐盘和计算 | 选择米饭、蛋、菜，通过拖拽或点击入盘。检查克数和营养数值同步。替换或删除后撤销并恢复。 |
| What-if | 保留餐盘 A，B 同重量换糙米饭，验证其余食材及份量一致。保存并从历史打开。 |
| 人体与星图 | 播放蛋白质旅程并查看小肠，切换星空和知识网络，检索并点开新增来源。 |
| 进度 | 保存餐食、实验及测验结果，刷新后手账仍显示进度。 |
| 无凭据 | 搜索界面明确说明未配置，仍可查看和收藏内置资料。 |
| 有凭据 | 实际检查知乎社区、全网搜索和直答返回情况，并打开来源核对原文。需要提供赛事凭据与可访问知乎的部署网络。 |

## 部署

在支持 Node.js 22+ 的服务中指定启动命令 `npm start`、环境变量 `HOST=0.0.0.0` 及平台提供的 `PORT`。在平台的密钥设置中填写 `ZHIHU_ACCESS_SECRET`。健康检查使用 `GET /api/status`。前端和 API 通过同一域名提供。部署后在 HTTPS 上验证 3D、持久化与实际接口授权。

赛事要求可运行 Demo、产品说明计划书与自部署服务。技术指南是飞书文档，官方 Skill 为 ZIP。本环境无法直接读取这两个原始附件，接入时交叉检查了同版本 Skill 的公开镜像和知乎开放平台文档。2026 年 12 月 3 日没有赛事 Access Secret，真实调用和公开提交待完成。[赛事官网](https://hackathon-s3.event.zhihu.com/) · [技术指南](https://rcnmkynuc7as.feishu.cn/wiki/WrJswoU8EiFbkzkzSuWcl9iDnom) · [官方 Skill 下载](https://developer-cdn.zhihu.com/zhihu-cli/releases/stable/skill/zhihu-cli-skill.zip) · [Skill 镜像参考](https://github.com/z-orzi/zhiji-radar/tree/master/zhihu-hackathon-skill/official-cli-skill/zhihu)

桌面浏览器已验证 3D 场景、WASD/F/Esc、自动寻路、换米对照（纤维 +2.10 g）、人体旅程、参考资料扩展、收藏、测验和刷新存档。390 px 宽度检查未发现页面横向溢出。实体手机手势和比赛服务器端到端调用待验收。

当前范围包括三道本地题、三条人体旅程、三项挑战和动态来源星图节点。知乎热榜、生成式题库、跨设备同步、音效和正式部署尚未实现。

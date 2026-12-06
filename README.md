# Food Quest · UI Lab（2D 界面视觉改版实验）

这是一个**完全隔离的实验副本**，用于验证新的 2D 界面美术方向。原始工程 `../food-quest-dev` 没有被修改任何字节（已用 md5 校验）。

3D 厨房、渲染器、寻路、镜头、美术网格全部原样保留：`kitchen.mjs`、`render.mjs`、`kitchen-art.mjs`、`characters.mjs`、`world-layout.mjs`、`math.mjs`、`room-furniture.mjs`、`still-life.mjs`、`kitchen-dressing.mjs`、`miniatures.mjs`、`food-icons.mjs`、`digestive-atlas.mjs`、`foods.mjs` 均未改动。

## 运行

```bash
npm install          # 只装 tailwindcss（devDependency）
npm start            # 编译样式并启动 http://127.0.0.1:3000
npm run ui           # 只编译 Tailwind
npm run watch:ui     # 监听样式改动
npm run demo         # 生成离线单文件 FoodQuest-UI-Lab.html
```

演示参数：

- `?demo=1` 预置食材篮与餐盘，便于直接看效果
- `?station=fridge|island|stove|lab|body|stars|tasks` 直接打开某个探索站

## 设计方向

极简 + 电影感光影，参考 Vercel / Linear 的克制排版与苹果海报式的留白：

- **色板**：近黑 `#07070A` 面板，暖白 `#F2EFE9` 文字，单一强调色金 `#E7B45E`（蛋黄侦探），数据用薄荷 `#79C7B4` / 陶土 `#D98B7A`。
- **光影**：所有面板为半透明黑曜石玻璃（模糊 + 饱和度提升），1px 顶部轮廓光，柔和大范围投影，卡片悬停有跟随指针的极低透明度聚光，页面四周有电影式暗角与顶部主光。
- **排版**：系统无衬线（SF Pro / 苹方 / 微软雅黑），标题 -0.03em 字距，正文 13px，标签 10px 大写字距 0.16–0.22em，数字用等宽数字（tabular-nums）。
- **无大面积渐变**：只保留 1px 轮廓光、暗角与极低透明度聚光。
- **动效**：面板从右侧滑入并错峰入场，按钮按压回弹，点击位置粒子爆裂 + 光环扩散，星图节点脉冲与连线上流动的光点；全部遵循 `prefers-reduced-motion`。
- **Tailwind**：`src/ui.css` 用 `@tailwind` + `@layer components` 定义设计系统，编译到 `public/style.css`，运行时零依赖、可离线。

## 星图

`public/galaxy.mjs`：Canvas 2D 实现的星河。

- 三层视差星尘 + 斜向银河带（沿自身轴缓慢流动）+ 极低透明度星云。
- 节点为柔和光晕，当前节点带脉冲光环；连线为细弧，与当前节点相连的连线上有流动光点。
- 支持拖拽、滚轮缩放、双指缩放、点击涟漪；标签直接在画布上绘制，保证清晰。

## 相对原工程的改动

| 文件 | 改动 |
| --- | --- |
| `public/index.html` | 用 Tailwind 重写应用外壳，面板改为右侧侧滑 sheet + 独立遮罩 |
| `src/ui.css` → `public/style.css` | 全新设计系统（Tailwind 编译产物） |
| `public/galaxy.mjs` | 新增：Canvas 星河 |
| `public/sparks.mjs` | 新增：全局粒子层、点击爆裂、卡片聚光 |
| `public/app.mjs` | 接入粒子；面板改非模态 `show()` + 遮罩；深链参数；蛋黄侦探状态标签 |
| `public/meal-views.mjs` | 餐盘行重排为单行（食材 / 克数 / 删除），移除重复的生熟下拉；食材篮补充入口 |
| `public/exploration-views.mjs` | 星图替换为星河；修复测验卡片渲染出 `false` 文本的旧 bug |
| `package.json` | 增加 `ui` / `watch:ui` / `demo` 脚本与 tailwind 依赖 |

## 已知限制

- 侧滑面板改为非模态，焦点陷阱（focus trap）随之取消，正式合并时需补一个手动 focus trap。
- 粒子与星河按桌面调校，低端移动端未实测帧率；`prefers-reduced-motion` 下动效自动关闭。
- 知乎实时检索仍需本机服务版（离线单文件只保留内置资料）。
## 部署知乎热榜与用户中心

仓库带有编译后的样式。Node.js 22+ 可直接运行 `npm start`。容器可将 `HOST` 设为 `0.0.0.0`，由 HTTPS 反向代理提供访问。只有编辑样式时需要用 `npm ci` 安装构建工具，并运行 `npm run ui`。

- 部署时在 Node 服务的环境中设置 `ZHIHU_ACCESS_SECRET`、`ZHIHU_APP_ID`、`ZHIHU_APP_KEY` 和 `ZHIHU_REDIRECT_URI`。App ID 示例为 `1331`。请在知乎应用中登记完整的 HTTPS 回调地址，例如 `https://你的部署域名/api/zhihu/callback`，并开通「公开内容」权限。
- 热榜使用开放平台 Access Secret。关注与创作请求同时携带 Access Secret 和当前用户授权后的 OAuth token，由服务端调用。使用单实例运行，重启或令牌过期后用户需重新登录。静态托管和离线 Demo 不运行这些服务端功能。
- 回调校验 OAuth `state` 和发起登录的浏览器会话。请用已登记域名实测知乎是否回传相同的 `state`。缺失或不一致时，应用拒绝建立登录会话。


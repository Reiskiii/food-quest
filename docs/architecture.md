# 架构与数据

## 游戏和服务

- 延用已有 WebGL 厨房、正交相机和 Node HTTP 服务器。程序化低多边形网格保持单一美术风格，降低资源体积，也能直接复用已有碰撞与寻路布局。
- 相机独立旋转和缩放，阻尼跟随玩家。处于镜头方向一侧的外壁按方位隐藏以减少遮挡。角色采用平面圆碰撞体，家具采用轴对齐盒，点击走四邻网格 A*。渲染循环不发 AI 请求。
- 主动建议由本地事件驱动状态机根据食材、当前餐盘、区域和探索进度选择。查看资料或主动请教时才通过服务端请求知乎。搜索并行，直答以来源序号返回候选结果，客户端用同一份图数据展示星空和局部网络。
- 营养计算、对比和路由是可测试的函数。LocalStorage 保存食材、餐盘、实验、发现、收藏与测验，服务端无需保存玩家账户。
- 上游响应缺失或异常时显示可解释的状态。社区与全网条目锚定原文，来源可信度独立于玩家掌握程度。内置资料会明确标记。

## 食物成分和人体资料

- 61 条参考记录覆盖 9 个类别。营养字段来自 USDA Agricultural Research Service 的 FoodData Central，由 CalorTracker 2026-11-18 CC0 数据整理版选取。记录保留 FDC ID、英文描述、发布版本和能量字段口径，中文名称、份量和常见过敏原提示由游戏补充。整理版食品 CSV blob 为 `53da612a4da20ee0b156f79d412e78fd4f648923`。[USDA API 许可](https://fdc.nal.usda.gov/api-guide/) · [CC0 数据整理版](https://github.com/DavidArthur2/food-nutrition-dataset)
- 输入重量为该项生熟状态下的可食部重量。计算公式是每 100 g 数据乘实际重量再除以 100。缺失记作空值，部分餐食显示已知合计，涉及缺失时不显示对比差值。烹调对比引用各自实测或参考条目，不用固定比例换算生熟。份量是游戏默认值，实际品种、品牌、可食率、含水量和做法会改变结果。
- 人体图是一般生理知识示意，依据 [NIDDK 消化系统](https://www.niddk.nih.gov/health-information/digestive-diseases/digestive-system-how-it-works) 和 [OpenStax 人体解剖与生理](https://openstax.org/details/books/anatomy-and-physiology-2e)，没有个体医学预测。

# 资产与设计说明

`public/images/city.png` 是本次通过内置 imagegen 生成的原创城市视觉，已复制进工程，不依赖生成缓存目录。仅用作气氛场景，不表示具体城市、真实车辆位置、路线几何或交通状态。

最终生成提示词：

> Create an original premium cinematic miniature model city photograph for a Chinese urban logistics operations web application. Wide landscape 3:2 composition, high oblique aerial view, exquisitely detailed physical architectural scale model, ivory modern midrise buildings, dark forest green trees, winding river and elegant bridge, small distribution warehouse and tiny delivery vans, quiet Nordic art direction, warm soft afternoon sunlight, pale sage ground, realistic tactile matte materials, tilt shift depth, sophisticated editorial photography. City concentrated toward center and right with open darker forest green park space left, no text, no logos, no interface, no lines or route overlays, no blue neon. High detail, photography quality. Save output as project usable image.

品牌符号与 favicon 由本工程使用简单几何形状原创绘制。森林绿、奶油白与柠檬黄来自用户指定 tokens；异常警示使用独立橙棕、错误使用红棕、成功使用语义绿色。

英文字体 Manrope、数字字体 DM Mono 通过 `@fontsource` 包本地托管，遵循 SIL Open Font License；授权文件保留在相应 npm 包内。中文使用设备已有的苹方、微软雅黑或 Noto Sans SC，不下载受限字体。图标来自 Lucide，遵循 ISC License。

`screenshots/` 是真实运行的前端页面截图，画面中的数据均为显式 DEMO 样例。示例指标不构成真实业务优化结果或性能结论。

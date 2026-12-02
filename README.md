# 运筹助手

面向城市配送司机和调度员的异常处置与恢复决策前端，使用 Vue 3、TypeScript、Vite、Pinia 和高德地图 JavaScript API 2.0。

新版 Web 位于仓库根目录，拉取后直接在根目录安装和运行。包含队友交付的新版前端能力与工作空间设计精修；后端副本、部署资料、交接包和真实本地凭据不随本次上传。

## 启动

本机验证环境：Node 24.16.0、npm 11.13.0、Microsoft Edge。

```powershell
npm ci
npm run dev -- --port 5177 --strictPort
```

可主动选择“武汉联调本地样例”进入调度员或司机演示。真实API失败不会自动切换演示。真实登录需要可用后端及授权账号。

## 主要能力

- 总览、车队任务、异常工作台、影响分析和候选生成。
- 原计划与候选顺序对照、地图订单联动、约束和变更清单。
- 调度审批、司机回执、后端ACTIVE、到达及完成反馈。
- 多轮补问、conversation_id、历史分页与筛选、CHAT/计算JOB/MAP_ROUTING和恢复查询。
- 司机桌面任务/地图双栏、移动任务优先布局与地图展开。

批准不等于ACTIVE，到达不等于配送完成。武汉模拟点位、SCHEMATIC示意连线、ROAD道路几何及业务ETA保持区分，不伪造真实车辆GPS。

## 本机配置

根据 `.env.example` 创建 `.env.local`。业务API通过 `API_PROXY_TARGET` 配置同源代理。地图需要本机 Web JS Key 与 `VITE_AMAP_SERVICE_HOST=/_AMapService`。

安全密钥只放在 `.env.amap-server.local` 的服务端变量 `AMAP_SECURITY_JSCODE`，或使用团队正式安全代理；可选Web服务Key只供服务端道路预览。见 `.env.amap-server.example`。

真实凭据不提交到Git。Web端Key按SDK机制用于浏览器，应配置来源限制；安全密钥不得使用VITE前缀或写入组件、HTML。开发代理仅供本机使用，生产需配置同源服务端代理。

## 检查

```powershell
npm run typecheck
npm run build
$env:PLAYWRIGHT_PORT='5182'
npx playwright test
node --test server/production.test.mjs
```

浏览器测试使用受控API、独立演示和标明的SDK替身，不代表真实后端、真实模型或真实道路服务验收。布局已检查1600/1440/1280/768/390px。

`npm run generate:api`用于获得最新OpenAPI后生成类型，需要按脚本提供同级 `backend/openapi.json`；运行和构建使用已生成的类型，不要求把后端放进Web仓库。

`src/`包含业务页面、状态、接口、地图适配和本地演示；`server/`包含安全代理与Web网关；`public/`为Web资源；`tests/`、`scripts/`用于验证。

本次代码更新不代表公网网站已部署。真实模型、真实道路及业务闭环仍需在可访问的后端上联合验收。

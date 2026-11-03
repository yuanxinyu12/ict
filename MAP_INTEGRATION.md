# 当前地图状态（2026-11-03，赛题一迁移）

默认页面不再启用旧 SVG 拓扑图，也不自动加载公共地标演示坐标。最新接口仍无真实地理数据，页面明确标注待接入，授权订单列表与配送时间线保持可用。

MapView 保留 MapLibre 延迟加载入口，仅在显式提供地理数据与正式地图配置，且通过坐标系、来源、时间、快照、方案/路线版本校验时加载。GeographicMap 使用配置的样式，不再强制使用杭州演示范围或本地瓦片。地图失败不影响列表操作。地理契约是前端适配类型，不代表后端已提供对应字段或新接口。

最小待交付数据：仓库/配送点/车辆坐标、坐标系、位置采集时间、来源与版本、绑定快照及路线/方案版本的道路几何、合法底图配置和署名。详见 本地迁移记录（不随 Web 仓库上传）。

以下保留 2026-10-28 升级历史，关于默认节点网络与旧测试数量的描述已被本段和迁移记录取代。

---

# 地图与桌面布局升级交付说明

## 本次结果

保留森林绿、奶油白、柠檬黄设计系统，新增可复用的 SVG 配送节点网络和可按条件启用的 MapLibre GL JS 适配器。司机端在 1024px 起使用真正的桌面双栏：左侧任务与执行，右侧配送网络；桌面使用顶部胶囊导航，移除移动底部导航。768px 及以下保留任务优先的单栏和底部导航，提供小地图及独立全屏展开。769–1023px 使用较紧凑的双栏。

调度异常工作台新增车辆范围选择、节点路线和联动订单列表。恢复方案页使用「原计划 → 异常影响 → 恢复候选 → 变更与约束」的结构，支持原快照与所选候选切换、原路线虚线叠加、变化节点高亮、风险标识、逐站对照、约束与审批状态。点击订单或节点可双向选择；候选切换同步更新路线、指标、变化与保留安排。

## 已核实的数据边界

唯一浏览器契约仍为 `handoff/前端/openapi.json`。本次检查了 ContextOutput、VehicleOutput、OrderOutput、RouteStopInput、PlanOutput 与 OrderImpact：

| 当前已提供 | 实际用途 |
| --- | --- |
| `warehouse_node_id` | 区分配送仓库；缺失时标为起点待确认，不连出虚构仓库路线 |
| `location_node_id`、`location_time` | 标示车辆最近确认节点；位置节点不在图内时注明图外，不分配任意位置 |
| `route_stops`、`sequence_no` | 生成真实停靠顺序；图上坐标只属于抽象排布 |
| `orders`、`delivery_node_id` | 订单与节点关联，显示授权任务与收货截止 |
| `route_revision`、快照 ID 和版本 | 显示当前配送快照的路线版本 |
| `target_routes`、`changes`、`metrics`、`constraints` | 候选对比、顺序调整、保留任务与约束展示 |
| `original_eta`、`updated_eta`、`delay_minutes` | 展示异常影响分析的原 ETA、异常后 ETA 和延误 |

当前契约**没有**经纬度、道路几何、可用地图服务配置、候选逐站 ETA 或独立历史原路线。因此默认启用 SVG 节点网络，页面明确标注「非地理地图 / 非实时导航」。没有自动读取 `facts` 中猜测的经纬度，也没有随机生成坐标。

异常后 ETA 不是恢复后 ETA。候选延误与里程等指标直接显示服务端 `metrics`；没有由前端估算候选 ETA、道路距离、优化收益或迟到变化。保留站点数量是对服务端目标路线与变更记录的直接集合计数，不是优化预测。ACTIVE 状态只来自业务服务；司机地图始终使用当前配送快照，不把待审批或待接收方案作为有效路线。

## 组件

| 文件 | 职责 |
| --- | --- |
| `src/components/maps/RouteNetwork.vue` | 按业务顺序生成 SVG 节点和路径，区分仓库/任务/车辆确认节点，风险/变化/下一站标记，支持键盘选择和聚焦；节点抽象位置在候选切换时保持稳定 |
| `src/components/maps/MapView.vue` | 模式与数据门控、任务详情、网络/地理地图切换、版本状态、全屏展开、焦点限制、错误降级；全屏通过 Teleport 脱离页面层级 |
| `src/components/maps/GeographicMap.vue` | 延迟加载 MapLibre，渲染经过验证的 WGS84 节点和服务端道路几何，仓库/车辆标记、选中与风险样式、来源署名、缩放和聚焦 |
| `src/components/maps/types.ts` | 独立的前端地理适配契约，以及坐标系、数据完整性、快照/方案/路线版本校验 |
| `src/components/maps/maps.css` | 节点与地图交互样式、路线入场、选中反馈、手机适配 |
| `src/workspace-upgrade.css` | 司机桌面布局、调度地图工作区和方案比较布局 |

组件不自行调用未知业务接口。当前业务页面只传入已授权的现有车辆、订单、路线和分析数据。未来从经确认的后端响应适配出 `GeographicRouteData` 与 `GeographicMapConfig` 后，传给 MapView 的 `geography` 和 `mapConfig` 即可开启地理地图能力；没有修改现有 OpenAPI。

```vue
<MapView
  :context="authorizedContext"
  :stops="authorizedStops"
  :vehicle-id="selectedVehicleId"
  v-model:selected-order="selectedOrderNo"
  :geography="validatedGeography"
  :map-config="approvedMapConfig"
  :plan-id="selectedPlan?.plan_id ?? null"
  :plan-version="selectedPlan?.plan_version ?? null"
  :candidate="!!selectedPlan"
/>
```

上述名称是前端组件参数，不表示新增后端接口或已经存在的服务端字段。适配必须由后续契约确认决定，不能用测试坐标填充正式页面。

## 最小后端数据补充清单

以下是联调建议，尚未写入现有后端 API。

| 必要数据 | 最小内容与约束 |
| --- | --- |
| 授权节点坐标表 | `node_id`、经度、纬度；覆盖仓库、相关停靠点和车辆最近位置节点；同一版本坐标系一致 |
| 坐标系与溯源 | 明确 WGS84 / GCJ-02 / BD-09，提供数据源、版本、更新时间。MapLibre 当前适配器只接收已规范化的 WGS84；不直接叠加 GCJ-02 或 BD-09 |
| 路线道路几何 | 具有明确坐标系的 GeoJSON LineString；每条关联 `vehicle_id`、`route_revision` 或 `plan_id` + `plan_version`。几何需对应具体路线，不能用节点间直线冒充道路导航 |
| 一致性信息 | 关联 `snapshot_id`、`snapshot_version`，保证坐标、停靠顺序、计划版本与几何属于同一快照；明确有效期与过期行为 |
| 地图服务配置 | 合法的低饱和地图样式 URL、瓦片/字形访问方式、浏览器可用凭据策略、坐标系、署名和授权；配置 CORS 与域名限制。平台私钥不能进入浏览器 |
| 位置语义 | 继续提供 `location_node_id`、`location_time`；若新增 GPS，需采集时间、来源和精度/质量状态。必须区分最近确认位置与连续实时定位 |

如果要进一步完成逐站时间收益和历史方案对比，还需：候选每站 ETA 与延误、原计划对应的延误指标、变更原因，以及按快照/方案版本读取历史原路线的能力。当前页面对这些缺项显示说明，不推算或虚构。

## 地理地图启用条件与降级

只有数据来源、版本、更新时间、署名、样式配置完整，坐标有效且为 WGS84，节点覆盖完整，快照 ID/版本一致，当前路线 revision 或候选 plan ID/version 匹配时，才允许切换地理地图。否则保留节点网络并说明原因。

地理组件加载异常、WebGL 不可用、样式/瓦片错误或 12 秒加载超时会恢复节点网络，保留所选订单。列表、时间线、异常上报、审批与执行操作均不依赖 MapLibre 成功。MapLibre JS/CSS 通过动态导入加载，默认 SVG 模式不请求地图服务或加载 GL 引擎。减少动画偏好同时作用于 SVG 路线和 MapLibre 聚焦。

## 真实接口与验证结果

本次未改动后端鉴权、算法和接口定义。再次实际请求 `http://127.0.0.1:8000/api/v1/health`，目标拒绝连接；因此无法获取本轮真实响应，也没有进行真实地理服务验收。已有 JWT、版本、审批、司机回执、异步任务与恢复查询逻辑保留。截图中的数据为显式 DEMO。

新增验证覆盖 1440px 桌面、1280px 笔记本、768px 平板、390px 手机，并额外检查 1600px 司机桌面双栏。覆盖车辆联动、订单/节点双向选择、候选切换、风险节点、原路线切换、全屏层与 Escape、缺坐标提示、地理加载失败后的降级和列表可用性。地理坐标测试仅位于隔离测试 fixture 中，未接入产品页面。

截图目录：`screenshots/upgrade/`。主要文件为 `driver-1600.png`、`driver-1440.png`、`driver-1280.png`、`driver-768.png`、`driver-390.png`、`dispatcher-1440.png`、`plans-1440.png`、`plans-390.png` 和各尺寸的 `driver-expanded-*.png`。


最终验证：`npm run typecheck` 与 `npm run build` 通过，`npm test` 共 23 项全部通过（约 29 秒）。构建中的 MapLibre 独立包约 1.07 MB，按需加载；默认节点模式主 JS 约 204 kB（gzip 约 75 kB）。生产构建仍有 GL 引擎大块提示，未通过提高阈值隐藏该提示。

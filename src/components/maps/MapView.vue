<script setup lang="ts">
import {
  computed,
  defineAsyncComponent,
  ref,
  watch,
  onUnmounted,
  onErrorCaptured,
  nextTick,
} from "vue";
import {
  Expand,
  Minimize2,
  Focus,
  Map,
  Network,
  Truck,
  MapPin,
  X,
  ArrowRight,
  Package,
  Clock3,
} from "lucide-vue-next";
import type { Context, Schema } from "../../api/types";
import { label, time } from "../../lib/format";

import {
  geographyIssue,
  type GeographicRouteData,
  type GeographicMapConfig,
  type Stop,
} from "./types";
const GeographicMap = defineAsyncComponent({
  loader: () => import("./GeographicMap.vue"),
  onError(_e, _retry, fail) {
    fail();
  },
});
const props = withDefaults(
  defineProps<{
    context: Context | null;
    stops: Stop[];
    baseline?: Stop[];
    vehicleId: string;
    selectedOrder?: string;
    riskOrders?: string[];
    changes?: Schema["Change"][];
    candidate?: boolean;
    planId?: string | null;
    planVersion?: number | null;
    planStatus?: string;
    nextOrder?: string;
    geography?: GeographicRouteData;
    mapConfig?: GeographicMapConfig;
    compact?: boolean;
    title?: string;
    dataMode?: string;
    inspect?: boolean;
  }>(),
  {
    selectedOrder: "",
    candidate: false,
    planId: null,
    inspect: true,
    title: "城市配送地图",
  },
);
const emit = defineEmits<{
  "update:selectedOrder": [string];
  select: [string];
}>();
const root = ref<HTMLElement>();
let previousFocus: HTMLElement | null = null;
let previousOverflow = "";
const expanded = ref(false),
  focusOrder = ref(""),
  message = ref(""),
  retry = ref(0),
  mapReady = ref(false),
  routeKind = ref<"road" | "connections" | "empty">("empty");
const mappedData = computed(() =>
  geographyIssue(
    props.geography,
    props.mapConfig,
    props.context,
    props.stops,
    props.vehicleId,
    props.planId,
    props.planVersion,
  )
    ? undefined
    : props.geography,
);
function ready(result: {
  kind: "road" | "connections" | "empty";
  points: number;
}) {
  mapReady.value = true;
  routeKind.value = result.kind;
}
const selected = computed(() =>
  props.stops.find((s) => s.order_no === props.selectedOrder),
);
const order = computed(() =>
  props.context?.orders.find((o) => o.order_no === props.selectedOrder),
);
const vehicle = computed(() =>
  props.context?.vehicles.find((v) => v.vehicle_id === props.vehicleId),
);
function select(orderNo: string) {
  emit("update:selectedOrder", orderNo);
  emit("select", orderNo);
}
function failure(reason: string) {
  message.value = reason;
}
function reload() {
  message.value = "";
  mapReady.value = false;
  retry.value++;
}
onUnmounted(() => {
  window.removeEventListener("keydown", escape);
  if (expanded.value)
    document.documentElement.style.overflow = previousOverflow;
});
onErrorCaptured(() => {
  failure("地图组件暂时无法加载，请重试。业务列表仍可使用。");
  return false;
});
watch(
  () => props.selectedOrder,
  (order) => {
    if (focusOrder.value) focusOrder.value = order;
  },
);
function escape(e: KeyboardEvent) {
  if (e.key === "Escape") expanded.value = false;
  if (e.key === "Tab" && expanded.value) {
    const all = [
      ...root.value!.querySelectorAll<HTMLElement>(
        'button:not(:disabled),[tabindex="0"]',
      ),
    ];
    const first = all[0],
      last = all.at(-1);
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last?.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first?.focus();
    }
  }
}
watch(expanded, async (value) => {
  if (value) {
    previousFocus = document.activeElement as HTMLElement;
    previousOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    window.addEventListener("keydown", escape);
    await nextTick();
    root.value
      ?.querySelector<HTMLElement>('[aria-label="收起配送地图"]')
      ?.focus();
  } else {
    document.documentElement.style.overflow = previousOverflow;
    window.removeEventListener("keydown", escape);
    await nextTick();
    previousFocus?.focus();
  }
});
watch(
  () => props.vehicleId,
  () => {
    focusOrder.value = "";
    message.value = "";
    emit("update:selectedOrder", "");
  },
);
watch(
  () => props.planId,
  () => {
    focusOrder.value = "";
  },
);
</script>
<template>
  <Teleport to="body" :disabled="!expanded">
    <section
      ref="root"
      :role="expanded ? 'dialog' : 'region'"
      :aria-modal="expanded ? true : undefined"
      class="map-view"
      :class="{ expanded, compact, candidate }"
      :aria-label="title"
    >
      <header class="map-header">
        <div>
          <span class="eyebrow"
            >MAP ADAPTER / DATA PENDING
            <span v-if="dataMode === 'demo'">/ DEMO</span></span
          >
          <h3>{{ title }}</h3>
        </div>
        <div class="map-controls">
          <button
            class="icon-button"
            :aria-label="focusOrder ? '恢复全部配送节点' : '聚焦选中配送节点'"
            :disabled="!mappedData || (!selectedOrder && !focusOrder)"
            @click="focusOrder = focusOrder ? '' : selectedOrder"
          >
            <Focus :size="17" /></button
          ><button
            class="icon-button"
            :aria-label="expanded ? '收起配送地图' : '展开配送地图'"
            @click="expanded = !expanded"
          >
            <Minimize2 v-if="expanded" :size="17" /><Expand v-else :size="17" />
          </button>
        </div>
      </header>
      <div class="map-mode-bar real-map-bar">
        <span class="map-place-label"
          ><MapPin :size="13" />{{
            mappedData ? "地理地图 · 已配置数据源" : "地图数据尚未接入"
          }}</span
        ><span class="map-plan-badge" :class="{ preview: candidate }">{{
          candidate
            ? "方案预览 · " + label(planStatus)
            : "当前有效路线 · REV " + (vehicle?.route_revision ?? "—")
        }}</span>
      </div>
      <div
        class="map-canvas"
        :class="{ focused: !!focusOrder }"
        :data-map-ready="mapReady"
        :data-route-kind="routeKind"
        :data-plan="planId || 'current'"
      >
        <GeographicMap
          v-if="mappedData && mapConfig"
          :data="mappedData"
          :config="mapConfig"
          :context="context"
          :stops="stops"
          :baseline="baseline"
          :vehicle-id="vehicleId"
          :plan-id="planId"
          :plan-version="planVersion"
          :selected-order="selectedOrder"
          :candidate="candidate"
          :risk-orders="riskOrders"
          :changes="changes"
          :focus-order="focusOrder"
          :next-order="nextOrder"
          :demo="dataMode === 'demo'"
          :retry="retry"
          @select="select"
          @ready="ready"
          @failure="failure"
        />
        <div class="map-position">
          <Truck :size="16" />
          <div>
            <b>{{ vehicleId || "未选择车辆" }}</b
            ><small>{{
              mappedData
                ? "最近确认位置 · " + (vehicle?.location_node_id || "待确认")
                : "车辆地理位置待后端提供"
            }}</small>
          </div>
          <span>{{ time(vehicle?.location_time) }}</span>
        </div>
        <div v-if="!mappedData" class="geography-missing">
          <MapPin :size="21" /><b>真实地理数据尚未接入</b>
          <p>
            当前业务仅提供节点编号与站点顺序。地图组件与布局已保留，等待仓库、配送点、车辆坐标及正式地图配置。
          </p>
        </div>
        <div class="map-scene-caption">
          <span>{{
            mappedData ? "真实地理数据" : "配送任务仍可通过列表查看与执行"
          }}</span
          ><small>{{
            routeKind === "road"
              ? "服务端道路几何"
              : routeKind === "connections"
                ? "点位连线 · 非道路导航"
                : "不使用虚构坐标或驾驶路线"
          }}</small>
        </div>
        <div v-if="message" class="real-map-error" role="status">
          <span>{{ message }}</span
          ><button @click="reload">重新加载</button>
        </div>
      </div>
      <div v-if="selected && inspect" class="map-node-inspector">
        <div class="inspector-heading">
          <span><Package :size="14" /> 关联配送任务</span
          ><button
            class="icon-button"
            aria-label="取消节点选择"
            @click="select('')"
          >
            <X :size="14" />
          </button>
        </div>
        <b>{{ order?.facts.name || selected.node_id }}</b>
        <div class="inspector-ids mono">
          {{ selected.order_no }} / {{ selected.node_id }}
        </div>
        <div class="inspector-facts">
          <span
            >停靠顺序 <b>{{ selected.sequence_no }}</b></span
          ><span>{{ candidate ? "候选安排" : label(selected.status) }}</span>
        </div>
        <small
          ><Clock3 :size="11" /> 收货截止
          {{ time(order?.latest_arrival) }}</small
        >
        <p
          v-if="riskOrders?.includes(selected.order_no)"
          class="inspector-risk"
        >
          异常影响节点 · 请核对时间窗风险
        </p>
      </div>
      <footer class="map-footer">
        <div class="map-legend">
          <span><i class="legend-current" />所选路线</span
          ><span v-if="candidate"><i class="legend-baseline" />原计划</span
          ><span><i class="legend-risk" />异常任务</span
          ><span><i class="legend-next" />下一站 / 变更</span>
        </div>
        <small>{{
          mappedData
            ? "WGS84 · " + geography?.version
            : "坐标系 / 地理来源 / 道路几何待提供"
        }}</small>
      </footer>
      <div v-if="expanded" class="expanded-safety">
        请在安全停车后进行详细操作。路线示意以当前授权快照为准。
      </div>
    </section>
  </Teleport>
</template>

<script setup lang="ts">
import { computed } from "vue";
import type { Schema } from "../../api/types";
type Stop = Schema["RouteStopInput"];
const props = defineProps<{
  baseline: Stop[];
  target: Stop[];
  changes: Schema["Change"][];
  selectedOrder: string;
  active: boolean;
  invalid: boolean;
}>();
const emit = defineEmits<{ select: [string] }>();
const changed = computed(() => new Set(props.changes.map((c) => c.order_no)));
const rows = computed(() => [
  {
    label: props.active ? "当前业务快照" : "原配送顺序",
    stops: [...props.baseline].sort((a, b) => a.sequence_no - b.sequence_no),
    candidate: false,
  },
  {
    label: props.invalid
      ? "失效方案顺序"
      : props.active
        ? "生效方案顺序"
        : "所选候选顺序",
    stops: [...props.target].sort((a, b) => a.sequence_no - b.sequence_no),
    candidate: true,
  },
]);
</script>
<template>
  <section class="route-sequence-compare" aria-label="配送顺序对照">
    <div v-for="row in rows" :key="row.label" class="sequence-line">
      <span>{{ row.label }}</span>
      <ol v-if="row.stops.length">
        <li v-for="stop in row.stops" :key="stop.stop_id">
          <button
            type="button"
            :aria-label="`${row.label}：第${stop.sequence_no}站 ${stop.node_id}，订单${stop.order_no}`"
            :aria-pressed="selectedOrder === stop.order_no"
            :class="{ adjusted: row.candidate && changed.has(stop.order_no) }"
            @click="emit('select', stop.order_no)"
          >
            <b>{{ stop.node_id }}</b
            ><span>{{ stop.order_no }}</span>
            <small v-if="row.candidate">{{
              changed.has(stop.order_no) ? "调整" : "保留"
            }}</small>
          </button>
        </li>
      </ol>
      <small v-else>暂未提供站点顺序</small>
    </div>
    <p>
      {{
        invalid
          ? "失效方案仅供核对，不可用于执行。"
          : "按业务接口站点序号展示，点击订单与地图联动；候选顺序不代表已生效。"
      }}
    </p>
  </section>
</template>

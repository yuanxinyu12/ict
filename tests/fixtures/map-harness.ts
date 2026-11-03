// Isolated component test only. These synthetic coordinates never reach production views.
import { createApp, h, ref } from "vue";
import MapView from "../../src/components/maps/MapView.vue";
import { mockRequest } from "../../src/mock/transport";
import type { Context } from "../../src/api/types";
import type { GeographicRouteData } from "../../src/components/maps/types";
import "../../src/styles.css";
import "../../src/components/maps/maps.css";
import "../../src/workspace-upgrade.css";
const context = await mockRequest<Context>("/delivery-context?vehicle_id=V01");
const coordinates: [number, number][] = [
  [120, 30],
  [120.01, 30.01],
  [120.02, 30.02],
  [120.03, 30.03],
];
const geography: GeographicRouteData = {
  coordinateSystem: "WGS84",
  source: "SYNTHETIC_TEST_ONLY",
  version: "fixture-v1",
  observedAt: new Date().toISOString(),
  snapshotId: context.snapshot_id,
  snapshotVersion: context.snapshot_version,
  nodes: [
    ...context.route_stops.map((s, i) => ({
      nodeId: s.node_id,
      coordinates: coordinates[i]!,
    })),
    { nodeId: context.warehouse_node_id!, coordinates: [119.99, 29.99] },
  ],
  routes: [
    {
      vehicleId: "V01",
      planId: null,
      planVersion: null,
      routeRevision: 1,
      coordinates,
    },
  ],
};
createApp({
  setup() {
    const selectedOrder = ref("O001"),
      count = ref(0);
    return () =>
      h("main", { style: "max-width:920px;margin:30px auto" }, [
        h(MapView, {
          context,
          stops: context.route_stops,
          vehicleId: "V01",
          selectedOrder: selectedOrder.value,
          "onUpdate:selectedOrder": (v: string) => (selectedOrder.value = v),
          geography,
          mapConfig: {
            styleUrl: "/unavailable-map-style.json",
            sourceName: "TEST_ONLY",
            attribution: "Synthetic test fixture",
          },
          title: "地图故障测试",
          dataMode: "demo",
        }),
        h(
          "button",
          { class: "primary", onClick: () => count.value++ },
          `列表执行反馈 ${count.value}`,
        ),
      ]);
  },
}).mount("#fixture");

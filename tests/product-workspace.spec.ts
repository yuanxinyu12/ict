import { test, expect } from "./test";
import type { Page } from "@playwright/test";
async function demo(page: Page) {
  await page.goto("/");
  await page
    .getByRole("button", { name: "武汉联调本地样例", exact: true })
    .click();
  await page.getByRole("button", { name: "调度员演示", exact: true }).click();
}
for (const width of [1600, 1440, 1280, 768, 390]) {
  test(`运营工作区 ${width}px：首屏层级、协作开合和异常操作不被地图遮挡`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: width <= 768 ? 844 : 1000 });
    await demo(page);
    await expect(
      page.getByRole("region", { name: "配送运营概况" }),
    ).toBeVisible();
    expect(
      (await page
        .getByRole("heading", { name: "当前配送", exact: true })
        .boundingBox())!.y,
    ).toBeLessThan(180);
    const opener = page.getByRole("button", {
      name: "打开智能助手",
      exact: true,
    });
    await opener.click();
    await expect(opener).toHaveAttribute("aria-expanded", "true");
    await expect(page.getByLabel("发送给智能助手")).toBeFocused();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.getByRole("button", { name: "关闭助手", exact: true }).click();
    await expect(opener).toBeFocused();
    await expect(opener).toHaveAttribute("aria-expanded", "false");
    await page.getByRole("link", { name: "处理异常", exact: true }).click();
    const map = page.locator(".incident-map-main");
    const detail = page.locator(".incident-detail");
    const m = (await map.boundingBox())!,
      d = (await detail.boundingBox())!;
    expect(
      m.x + m.width <= d.x + 1 ||
        d.x + d.width <= m.x + 1 ||
        m.y + m.height <= d.y + 1 ||
        d.y + d.height <= m.y + 1,
    ).toBe(true);
    await page
      .getByRole("button", { name: "执行影响分析", exact: true })
      .click();
    await expect(page.getByText("当前有效分析", { exact: true })).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  });
}
test("历史会话筛选不发送草稿，恢复后输入和分页入口保持独立", async ({
  page,
}) => {
  await demo(page);
  await page.getByRole("button", { name: "打开智能助手", exact: true }).click();
  const input = page.getByLabel("发送给智能助手");
  await input.fill("堵车了。");
  await page.getByRole("button", { name: "发送消息", exact: true }).click();
  await expect(page.locator(".chat-message.assistant")).toBeVisible();
  await input.fill("尚未发送的补充");
  await page.getByRole("button", { name: "历史会话", exact: true }).click();
  await expect(page.locator(".history-item")).toHaveCount(1);
  await page.getByLabel("筛选已加载会话").fill("不存在的订单");
  await expect(page.locator(".history-item")).toHaveCount(0);
  await expect(page.getByText("没有匹配的会话，可更换关键词。")).toBeVisible();
  await expect(input).toHaveValue("尚未发送的补充");
  await page.getByLabel("筛选已加载会话").clear();
  await page.locator(".history-item").click();
  await expect(page.locator(".history-item")).toHaveAttribute(
    "aria-current",
    "true",
  );
  await expect(page.locator(".chat-message.user")).toHaveCount(1);
  await expect(input).toHaveValue("尚未发送的补充");
  const h = (await page
    .getByRole("region", { name: "会话记录" })
    .boundingBox())!;
  const c = (await page.locator(".chat-compose").boundingBox())!;
  expect(h.y + h.height).toBeLessThan(c.y);
});
test("顺序对照按候选更新，并与订单地图联动，候选保持待审批", async ({
  page,
}) => {
  await demo(page);
  await page.goto("/#/incidents");
  await page.getByRole("button", { name: "执行影响分析", exact: true }).click();
  await expect(page.getByText("当前有效分析", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "生成恢复候选", exact: true }).click();
  await page.getByRole("link", { name: /比较.*候选/ }).waitFor();
  await page.goto("/#/plans");
  const sequence = page.getByRole("region", { name: "配送顺序对照" });
  const original = await sequence.locator(".sequence-line").first().innerText();
  const firstCandidate = await sequence
    .locator(".sequence-line")
    .last()
    .innerText();
  await sequence
    .locator(".sequence-line")
    .first()
    .getByRole("button")
    .nth(1)
    .click();
  await expect(page.locator(".map-node-inspector")).toContainText("O002");
  await page.locator(".candidate-tabs button").last().click();
  await expect(page.locator(".candidate-tabs button").last()).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  expect(await sequence.locator(".sequence-line").last().innerText()).not.toBe(
    firstCandidate,
  );
  expect(await sequence.locator(".sequence-line").first().innerText()).toBe(
    original,
  );
  await expect(
    sequence.locator(".sequence-line").first().locator("button b"),
  ).toHaveText(["A", "B", "C"]);
  await expect(
    sequence.locator(".sequence-line").last().locator("button b"),
  ).toHaveText(["C", "A", "B"]);
  await expect(page.locator(".plan-status-bar")).toContainText("待审批");
  await expect(page.locator(".map-plan-badge")).toContainText("方案预览");
});

test("车队未载入任务快照时显示待查，不推断为零单", async ({ page }) => {
  await demo(page);
  const row = page.locator(".fleet-board-row").filter({ hasText: "YC-1002" });
  await expect(row).toContainText("任务待读取");
  await expect(row).not.toContainText("0 单未完成");
});

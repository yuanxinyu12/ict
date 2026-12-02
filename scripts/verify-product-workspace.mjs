import { chromium } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
const phase = process.argv[2] || "after";
const root = `screenshots/product-workspace/${phase}`;
mkdirSync(root, { recursive: true });
const browser = await chromium.launch({ channel: "msedge" });
const report = [];
async function shot(page, name) {
  await page.waitForTimeout(450);
  await page.screenshot({ path: `${root}/${name}.png`, fullPage: true });
  report.push({
    name,
    overflow: await page.evaluate(
      () => document.documentElement.scrollWidth > innerWidth,
    ),
    mapReady: await page
      .locator(".amap-workspace")
      .first()
      .getAttribute("data-sdk-ready")
      .catch(() => null),
  });
}
async function login(page, role) {
  await page.goto("http://127.0.0.1:5177/");
  await page
    .getByRole("button", { name: "武汉联调本地样例", exact: true })
    .click();
  await page.getByRole("button", { name: role, exact: true }).click();
}
try {
  for (const width of phase === "before"
    ? [1440, 390]
    : [1600, 1440, 1280, 768, 390]) {
    const page = await browser.newPage({
      viewport: { width, height: width <= 768 ? 844 : 1000 },
      reducedMotion: "reduce",
    });
    await page.goto("http://127.0.0.1:5177/");
    await shot(page, `login-${width}`);
    await login(page, "调度员演示");
    await page.locator(".overview-main").waitFor();
    await shot(page, `overview-${width}`);
    await page
      .getByRole("button", { name: "打开智能助手", exact: true })
      .click();
    await shot(page, `assistant-${width}`);
    await page.getByLabel("发送给智能助手").fill("堵车了。");
    await page.getByRole("button", { name: "发送消息", exact: true }).click();
    await page.locator(".chat-message.assistant").waitFor();
    await page.getByRole("button", { name: "历史会话", exact: true }).click();
    await page.locator(".history-item").waitFor();
    await shot(page, `history-${width}`);
    await page.getByRole("button", { name: "关闭助手", exact: true }).click();
    await page.goto("http://127.0.0.1:5177/#/incidents");
    await page.locator(".incidents-main").waitFor();
    await shot(page, `incidents-${width}`);
    await page
      .getByRole("button", { name: "执行影响分析", exact: true })
      .click();
    await page.getByText("当前有效分析", { exact: true }).waitFor();
    await page
      .getByRole("button", { name: "生成恢复候选", exact: true })
      .click();
    await page.getByRole("link", { name: /比较.*候选/ }).waitFor();
    await page.goto("http://127.0.0.1:5177/#/plans");
    await page.locator(".candidate-tabs button").last().click();
    await shot(page, `plans-${width}`);
    await page.getByRole("button", { name: "批准此方案", exact: true }).click();
    await shot(page, `approval-${width}`);
    await page.keyboard.press("Escape");
    await page.close();
    const driver = await browser.newPage({
      viewport: { width, height: width <= 768 ? 844 : 1000 },
      reducedMotion: "reduce",
    });
    await login(driver, "司机演示");
    await driver.locator(".driver-main").waitFor();
    await shot(driver, `driver-${width}`);
    await driver
      .getByRole("button", { name: "上报配送异常", exact: true })
      .click();
    await shot(driver, `report-${width}`);
    await driver.close();
  }
} finally {
  await browser.close();
  writeFileSync(
    `${root}/verification.json`,
    JSON.stringify(
      { phase, businessSource: "explicit local Wuhan samples", report },
      null,
      2,
    ),
  );
}

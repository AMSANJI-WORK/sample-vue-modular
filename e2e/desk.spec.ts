import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
test.beforeEach(async ({ request, page }) => {
  await request.post("/api/reset");
  await page.goto("/");
  await expect(page.locator(".order")).toHaveCount(8);
});
test("smoke • routing, validation and a role change", async ({ page }) => {
  await page.locator(".search input").fill("EX-1042");
  await expect(page).toHaveURL(/q=EX-1042/);
  const send = page.getByRole("button", { name: "Request cancellation" });
  await send.click();
  await expect(page.getByText("Enter a reason to continue.")).toBeVisible();
  await page.locator("textarea").fill("Duplicate order");
  await send.dblclick({ delay: 25 });
  await expect(page.getByText("Duplicate order")).toHaveCount(1);
  await page.reload();
  await expect(page.locator(".search input")).toHaveValue("EX-1042");
  await expect(page.getByText("Duplicate order")).toBeVisible();
  await expect(page.getByRole("button", { name: "Approve" })).toHaveCount(0);
  await page.getByRole("button", { name: "Supervisor" }).click();
  await page.locator("textarea").fill("Confirmed");
  await page.getByRole("button", { name: "Approve" }).click();
  await expect(page.getByText("Confirmed")).toHaveCount(1);
  await expect(page.locator(".order .chip")).toHaveText("Cancelled");
});
test("two reviewers retain the losing draft", async ({ page, context }) => {
  const other = await context.newPage();
  await other.goto("/");
  for (const p of [page, other]) {
    await p.getByRole("button", { name: "Supervisor" }).click();
    await p.locator(".order").nth(1).click();
    await p.locator("textarea").fill(p === page ? "first" : "still editing");
  }
  await page.getByRole("button", { name: "Approve" }).click();
  await expect(page.getByText("first", { exact: true })).toBeVisible();
  await other.getByRole("button", { name: "Reject", exact: true }).click();
  await expect(other.getByRole("status")).toHaveCount(1);
  await expect(other.getByRole("status")).toContainText("Another reviewer");
  await expect(other.locator("textarea")).toHaveValue("still editing");
  await expect(other.locator("aside .chip")).toHaveText("Cancelled");
});
test("server role enforcement and version replay", async ({ request }) => {
  const data = { action: "approve", version: 2, reason: "checked" };
  const decide = (token: string) =>
    request.post("/api/orders/EX-1041", {
      data,
      headers: { Authorization: "Bearer " + token },
    });
  expect((await decide("demo-desk")).status()).toBe(403);
  expect((await decide("demo-review")).status()).toBe(200);
  expect((await decide("demo-review")).status()).toBe(409);
});
test("mobile keyboard, accessibility and display matrix", async ({
  page,
  browser,
}) => {
  console.log(browser.version());
  await page.evaluate(() => document.fonts.ready);
  if (process.env.CAPTURE)
    await page.screenshot({ path: "docs/desk.png", fullPage: true });
  for (const width of [1440, 768, 360]) {
    await page.setViewportSize({ width, height: 960 });
    for (let i = 0; i < 2; i++) {
      for (let j = 0; j < 2; j++) {
        await expect
          .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
          .toBeLessThanOrEqual(width);
        if (width === 1440) {
          const report = await new AxeBuilder({ page })
            .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
            .analyze();
          expect(
            report.violations.flatMap((v) =>
              v.nodes.map((n) => [v.id, n.target, n.failureSummary]),
            ),
          ).toEqual([]);
        }
        await page.locator("header .icon").click();
      }
      await page.locator(".lang").click();
    }
  }
  const first = page.locator(".order").first();
  await first.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(first).toBeFocused();
});
test("simulation retains notes and reset restores the seed", async ({
  page,
}) => {
  await page.getByRole("button", { name: "Demo settings" }).click();
  await page.getByLabel("Simulate a conflict on the next save").check();
  await page.keyboard.press("Escape");
  await page.locator("textarea").fill("keep this");
  await page.getByRole("button", { name: "Request cancellation" }).click();
  await expect(page.getByRole("status")).toContainText("Another reviewer");
  await expect(page.locator("textarea")).toHaveValue("keep this");
  await page.getByRole("button", { name: "Request cancellation" }).click();
  await expect(page.locator(".order .chip").first()).toHaveText("In review");
  await page.getByRole("button", { name: "Demo settings" }).click();
  await page.getByText("Restore 50 demo orders").click();
  await expect(page.locator(".order .chip").first()).toHaveText("Open");
  await expect(page.locator("textarea")).toHaveValue("");
});
test("late list responses cannot overwrite a new role or filter", async ({
  page,
  context,
}) => {
  await page.getByRole("button", { name: "Demo settings" }).click();
  await page.getByLabel("Slow requests by 850 ms").check();
  await page.keyboard.press("Escape");
  const slow = page.waitForRequest((r) => r.url().includes("q=Maya"));
  await page.locator("input[type=search]").fill("Maya");
  await slow;
  await page.getByRole("button", { name: "Supervisor" }).click();
  await page.locator("input[type=search]").fill("Noah");
  await expect(page.locator(".order").first()).toContainText("Noah");
  await expect(page.locator("aside")).toContainText("Noah");
  await context.setOffline(true);
  for (let i = 0; i < 3; i++)
    await page.getByRole("button", { name: "Refresh orders" }).click();
  await expect(
    page.getByText("Offline. Reconnect to save changes."),
  ).toHaveCount(1);
  await context.setOffline(false);
});

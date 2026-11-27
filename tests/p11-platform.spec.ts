import { expect, test } from "@playwright/test";

test("landing and privacy pages are public, study routes require a session", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Học tiếng Trung");
  await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /tiếng Trung/i);
  await page.getByRole("link", { name: "Quyền riêng tư" }).click();
  await expect(page).toHaveURL(/\/privacy$/);
  await page.goto("/leaderboard");
  await expect(page).toHaveURL(/\/auth\/sign-in\?callbackUrl=%2Fleaderboard$/i);
});

test("private community endpoints and cron reject unauthenticated requests", async ({ request }) => {
  expect((await request.get("/api/community")).status()).toBe(401);
  expect((await request.post("/api/community", {
    headers: { origin: "https://example.invalid" }, data: { enabled: true, alias: "Compass" },
  })).status()).toBe(403);
  expect((await request.post("/api/cron/push")).status()).toBe(401);
});

test("landing serves usable HTML without a JavaScript bundle", async ({ request }) => {
  const response = await request.get("/");
  expect(response.status()).toBe(200);
  expect(response.headers()["content-type"]).toContain("text/html");
  const html = await response.text();
  expect(html).toContain('href="/dashboard"');
  expect(html).not.toMatch(/<script\b/i);
});

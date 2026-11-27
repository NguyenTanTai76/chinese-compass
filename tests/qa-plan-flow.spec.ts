import { expect, test, type Page } from "@playwright/test";

const QA_EMAIL = process.env.BETA_TEST_EMAIL_A;
const QA_PASSWORD = process.env.BETA_TEST_PASSWORD_A;

async function signIn(page: Page) {
  await page.goto("/auth/sign-in");
  await page.locator("#email").fill(QA_EMAIL ?? "");
  await page.locator("#password").fill(QA_PASSWORD ?? "");
  await page.locator('button[type="submit"]').click();
  await expect(page).toHaveURL(/\/dashboard$/, { timeout: 25_000 });
}

async function completeOnboarding(page: Page) {
  await page.goto("/onboarding");
  await page.locator('input[name="level"][value="beginner"]').check();
  await page.locator('input[name="targetLevel"][value="hsk2"]').check();
  await page.getByRole("radio", { name: "Giao tiếp hàng ngày", exact: true }).click();
  await page.getByRole("button", { name: "60 phút", exact: true }).click();
  await page.locator('input[name="consistency"][value="daily"]').check();
  await page.locator('input[name="learningStyle"][value="balanced"]').check();
  await page.getByRole("checkbox", { name: "Từ vựng", exact: true }).check();
  await page.getByRole("checkbox", { name: "Ngữ pháp", exact: true }).check();
  await page.getByRole("button", { name: /Tạo lịch cá nhân hóa/, exact: true }).click();
  await expect(page.getByRole("heading", { name: "Đã tạo lịch học cá nhân hóa" })).toBeVisible({ timeout: 20_000 });
}

test.describe("offline indicator", () => {
  test("không hiện banner khi mạng bình thường (HEAD /_next/static/ trả 404/308, fetch coi là online vì chỉ ném khi lỗi mạng)", async ({ page, request }) => {
    const res = await request.fetch("/_next/static/", { method: "HEAD" });
    console.log(`HEAD /_next/static/ status: ${res.status()}`);
    await page.goto("/auth/sign-in");
    await expect(page.getByText(/Bạn đang làm việc offline/)).toBeHidden();
  });

  test("hiện banner khi mô phỏng mất mạng (điều kiện sự kiện 'offline')", async ({ page }) => {
    await page.goto("/auth/sign-in");
    await page.waitForTimeout(2000);
    await page.evaluate(() => window.dispatchEvent(new Event("offline")));
    await page.waitForTimeout(2000);
    const online = await page.evaluate(() => navigator.onLine);
    console.log("navigator.onLine after offline event:", online);
    await expect(page.getByText(/Bạn đang làm việc offline/)).toBeVisible({ timeout: 5000 });
    await page.evaluate(() => window.dispatchEvent(new Event("online")));
    await expect(page.getByText(/Bạn đang làm việc offline/)).toBeHidden();
  });
});

test.describe("plan flow with QA account", () => {
  test.beforeEach(async ({ page }) => {
    test.skip(!QA_EMAIL || !QA_PASSWORD, "BETA_TEST_EMAIL_A / BETA_TEST_PASSWORD_A chưa cấu hình");
  });

  test("tạo lịch 7 ngày, mở bài và đồng bộ lịch sang trình duyệt mới", async ({ page, browser }) => {
    test.setTimeout(90_000);
    await signIn(page);
    await completeOnboarding(page);
    await page.goto("/plan");
    await expect(page.getByRole("heading", { name: "Lịch học 7 ngày" })).toBeVisible();
    const nextLink = page.getByRole("link", { name: /Học tiếp:/ });
    await expect(nextLink).toBeVisible();
    const href = await nextLink.getAttribute("href");
    expect(href).toBeTruthy();
    const response = await page.goto(href!);
    expect(response?.ok()).toBe(true);
    expect(new URL(page.url()).pathname).toBe(new URL(href!, page.url()).pathname);

    await page.goto("/plan");
    await expect(nextLink).toHaveAttribute("href", href!);
    await page.reload();
    await expect(nextLink).toHaveAttribute("href", href!);

    const cleanContext = await browser.newContext();
    try {
      const fresh = await cleanContext.newPage();
      await signIn(fresh);
      await fresh.goto("/plan");
      await expect(fresh.getByRole("link", { name: "Đổi hồ sơ học tập" })).toBeVisible({ timeout: 15_000 });
      await expect(fresh.getByRole("link", { name: /Học tiếp:/ })).toHaveAttribute("href", href!);
    } finally {
      await cleanContext.close();
    }
  });
});

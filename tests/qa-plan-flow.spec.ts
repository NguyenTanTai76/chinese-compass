import { expect, test, type Page } from "@playwright/test";

const QA_EMAIL = process.env.BETA_TEST_EMAIL_A;
const QA_PASSWORD = process.env.BETA_TEST_PASSWORD_A;

async function signIn(page: Page) {
  await page.goto("/auth/sign-in");
  await page.locator("#email").fill(QA_EMAIL ?? "");
  await page.locator("#password").fill(QA_PASSWORD ?? "");
  await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
  await page.waitForTimeout(5000);
  if (page.url().includes("/auth/sign-in")) {
    throw new Error("Đăng nhập không chuyển hướng — vẫn ở trang /auth/sign-in");
  }
  await expect(page).toHaveURL(/\/dashboard$/);
}

async function completeOnboarding(page: Page) {
  await page.goto("/onboarding");
  await page.getByRole("radio", { name: "Nhập môn", exact: true }).click();
  await page.getByRole("radio", { name: "Giao tiếp hàng ngày", exact: true }).click();
  await page.getByRole("button", { name: "60 phút", exact: true }).click();
  await page.getByRole("radio", { name: "Mỗi ngày", exact: true }).click();
  for (const label of ["CN", "Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7"]) {
    await page.getByRole("button", { name: label, exact: true }).click();
  }
  await page.getByRole("radio", { name: "Cân bằng", exact: true }).click();
  await page.getByRole("checkbox", { name: "Từ vựng", exact: true }).click();
  await page.getByRole("checkbox", { name: "Ngữ pháp", exact: true }).click();
  await page.getByRole("button", { name: /Tạo lịch cá nhân hóa/, exact: true }).click();
  await expect(page.getByText(/Đã tạo lịch học cá nhân hóa/)).toBeVisible();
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

  test("đăng nhập, tạo lịch 7 ngày, mở bài, reload và kiểm tra lịch còn", async ({ page }) => {
    await signIn(page);
    await page.screenshot({ path: "tests/artifacts/plan-after-login.png", fullPage: true });

    await completeOnboarding(page);
    await page.goto("/plan");
    await expect(page.getByText(/Lịch học 7 ngày/)).toBeVisible();

    const firstTask = page.getByRole("listitem").first();
    await expect(firstTask).toBeVisible();
    const firstTitle = await firstTask.textContent();
    console.log(`Bài đầu tiên: ${firstTitle}`);

    const nextLink = page.getByRole("link", { name: /Học tiếp:/ });
    await expect(nextLink).toBeVisible();
    const href = await nextLink.getAttribute("href");
    expect(href).toBeTruthy();
    await page.goto(href!);
    await expect(page.locator("h1, h2")).toBeVisible({ timeout: 10000 });

    await page.reload();
    await page.goto("/plan");
    await expect(page.getByText(/Lịch học 7 ngày/)).toBeVisible();
    await expect(page.getByText(firstTitle ?? "")).toBeVisible();
  });

  test("mới ngữ cảnh trình duyệt cùng tài khoản: lịch không đi theo (localStorage only, không có Supabase StudyPlan trên staging)", async ({ page, browser }) => {
    test.skip(!QA_EMAIL || !QA_PASSWORD, "BETA_TEST_EMAIL_A / BETA_TEST_PASSWORD_A chưa cấu hình");
    await signIn(page);
    await completeOnboarding(page);
    await page.goto("/plan");
    await expect(page.getByText(/Lịch học 7 ngày/)).toBeVisible();

    const context2 = await browser.newContext();
    const page2 = await context2.newPage();
    await signIn(page2);
    await page2.goto("/plan");
    await expect(page2.getByText("Thiết lập hồ sơ học tập")).toBeVisible();
    await context2.close();
  });
});

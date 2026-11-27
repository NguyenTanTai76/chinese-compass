import { expect, test } from "@playwright/test";

test("registration validates both passwords and explains email confirmation", async ({ page }) => {
  await page.route("**/auth/v1/signup*", route => route.fulfill({
    json: { id: "00000000-0000-4000-8000-000000000001", aud: "authenticated", identities: [{}] },
  }));
  await page.goto("/auth/sign-in?mode=signup&callbackUrl=%2Ftoday");
  await page.getByLabel("Email", { exact: true }).fill("signup-test@example.test");
  await page.locator("#password").fill("Example-Only-42");
  await page.locator("#confirmPassword").fill("Different-Only-42");
  await page.locator('button[type="submit"]').click();
  await expect(page.getByText("Hai mật khẩu chưa khớp.")).toBeVisible();
  await page.locator("#confirmPassword").fill("Example-Only-42");
  await page.locator('button[type="submit"]').click();
  await expect(page.getByText(/kiểm tra hộp thư/)).toBeVisible();
});

test("email login preserves Today and mobile navigation contains the five shortcuts", async ({ page }) => {
  const email = process.env.BETA_TEST_EMAIL_A;
  const password = process.env.BETA_TEST_PASSWORD_A;
  test.skip(!email || !password, "Requires the configured QA account");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/auth/sign-in?callbackUrl=%2Ftoday");
  await page.getByLabel("Email", { exact: true }).fill(email!);
  await page.locator("#password").fill(password!);
  await page.locator('button[type="submit"]').click();
  await expect(page).toHaveURL(/\/today$/, { timeout: 30_000 });
  await expect(page.getByRole("link", { name: "Bắt đầu", exact: true })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Điều hướng nhanh" }).getByRole("link")).toHaveCount(5);
  for (const width of [390, 1366]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/speaking-gym/picture-talk");
    await expect(page.getByRole("heading", { name: "Mô tả tranh", exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  }
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto("/settings");
  const theme = page.getByLabel("Giao diện", { exact: true });
  await theme.selectOption("dark");
  await expect(page.locator("html")).toHaveClass(/\bdark\b/);
  await page.reload();
  await expect(theme).toHaveValue("dark");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

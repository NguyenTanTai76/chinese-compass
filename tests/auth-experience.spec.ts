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
  const renderLoops: string[] = [];
  page.on("console", message => {
    if (message.type() === "error" && message.text().includes("Maximum update depth exceeded")) renderLoops.push(message.text());
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/auth/sign-in?callbackUrl=%2Ftoday");
  await page.getByLabel("Email", { exact: true }).fill(email!);
  await page.locator("#password").fill(password!);
  await page.locator('button[type="submit"]').click();
  await expect(page).toHaveURL(/\/today$/, { timeout: 30_000 });
  await expect(page.getByRole("link", { name: "Bắt đầu", exact: true })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Điều hướng nhanh" }).getByRole("link")).toHaveCount(5);
  await page.reload();
  await expect(page.getByRole("link", { name: "Bắt đầu", exact: true })).toBeVisible();
  expect(renderLoops).toEqual([]);
  for (const width of [390, 1366]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/speaking-gym");
    await expect(page.getByRole("heading", { name: "Phòng luyện nói", exact: true })).toBeVisible();
    const cards = page.getByRole("article");
    await expect(cards.nth(2)).toBeVisible();
    const layout = await cards.evaluateAll(nodes => nodes.slice(0, 3).map(card => {
      const box = card.getBoundingClientRect();
      const description = card.querySelector("p")!.getBoundingClientRect();
      const action = card.querySelector("a")!.getBoundingClientRect();
      return { inset: description.left - box.left, actionBottom: action.bottom, actionHeight: action.height };
    }));
    expect(layout.every(card => card.inset >= 16 && card.actionHeight >= 44)).toBe(true);
    if (width === 1366) expect(new Set(layout.map(card => card.actionBottom)).size).toBe(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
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

test("Google cancellation returns to the form and preserves the protected destination", async ({ page }) => {
  await page.goto("/auth/callback?flow=google&error=access_denied&next=%2Ftoday");
  await expect(page.getByText("Bạn đã hủy đăng nhập Google. Bạn có thể thử lại.")).toBeVisible();
  expect(new URL(page.url()).searchParams.get("callbackUrl")).toBe("/today");
  await expect(page.getByRole("button", { name: "Đăng nhập với Google" })).toBeVisible();
});

test("Google reports an offline browser without leaving the sign-in form", async ({ page, context }) => {
  await page.goto("/auth/sign-in");
  const button = page.getByRole("button", { name: "Đăng nhập với Google" });
  await expect(button).toBeEnabled();
  await context.setOffline(true);
  try {
    await button.click();
    await expect(page.getByText("Bạn đang ngoại tuyến. Kết nối mạng rồi thử đăng nhập Google.")).toBeVisible();
    await expect(page).toHaveURL(/\/auth\/sign-in$/);
  } finally {
    await context.setOffline(false);
  }
});

test("registration actions fit on a phone and a laptop without scrolling", async ({ page }) => {
  for (const viewport of [{ width: 360, height: 640 }, { width: 1366, height: 650 }]) {
    await page.setViewportSize(viewport);
    await page.goto("/auth/sign-in?mode=signup");
    await expect(page.getByRole("button", { name: "Đăng nhập với Google" })).toBeInViewport({ ratio: 1 });
    await expect(page.locator('button[type="submit"]')).toBeInViewport({ ratio: 1 });
  }
});

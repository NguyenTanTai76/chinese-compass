import { chromium, expect, test } from "@playwright/test";

test("Voice Diary plays after reload with Storage unavailable and stores no public URL", async ({ baseURL }) => {
  const email = process.env.BETA_TEST_EMAIL_A;
  const password = process.env.BETA_TEST_PASSWORD_A;
  test.skip(!email || !password, "Requires a configured QA account");
  test.setTimeout(90_000);
  const browser = await chromium.launch({ args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"] });
  try {
    const context = await browser.newContext({ permissions: ["microphone"], baseURL });
    await context.addInitScript(() => {
      HTMLMediaElement.prototype.play = function () {
        document.documentElement.dataset.qaPlayed = this.src;
        return Promise.resolve();
      };
    });
    const page = await context.newPage();
    await page.goto("/auth/sign-in?callbackUrl=%2Fspeaking-gym%2Fvoice-diary");
    await page.locator("#email").fill(email!);
    await page.locator("#password").fill(password!);
    await page.locator('button[type="submit"]').click();
    await expect(page).toHaveURL(/\/speaking-gym\/voice-diary$/, { timeout: 30_000 });
    await page.getByRole("button", { name: "Bắt đầu ghi âm" }).click();
    const stop = page.getByRole("button", { name: "Dừng ghi âm" });
    await expect(stop).toBeEnabled({ timeout: 20_000 });
    await expect(page.getByText(/[1-9]\d*s \/ /)).toBeVisible({ timeout: 15_000 });
    await stop.click();
    await expect(page.getByRole("button", { name: "Phát bản ghi" })).toBeVisible();
    await page.reload();
    await page.route("**/storage/v1/**", route => route.abort());
    await page.getByRole("button", { name: "Phát bản ghi" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-qa-played", /^blob:/);
    const records = await page.evaluate(() => {
      const key = Object.keys(localStorage).find(item => item.startsWith("cc_voice_diary_v1:"));
      return key ? JSON.parse(localStorage.getItem(key) ?? "[]") : [];
    });
    expect(records).toHaveLength(1);
    expect(records[0].audioUrl).toBe("");
    await page.getByRole("button", { name: "Xóa bản ghi" }).click();
    await expect(page.getByRole("button", { name: "Phát bản ghi" })).toHaveCount(0);
  } finally {
    await browser.close();
  }
});

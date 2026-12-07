import { expect, test } from "./fixture";

test("Back from an appended article restores the index and its loaded posts", async ({ page }) => {
  await page.goto("/");
  const skip = page.getByRole("link", { name: "Skip to content" });
  await skip.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("main")).toBeFocused();
  await page.getByRole("link", { name: "Browse posts" }).click();
  await expect(page.getByRole("heading", { name: "Post index" })).toBeFocused();
  await expect(page).toHaveURL(/\/#post-index$/);

  const more = page.getByRole("button", { name: "Show More" });
  await more.focus();
  await page.keyboard.press("Enter");
  const article = page.getByRole("link", { name: "Letter number 13", exact: true });
  await expect(article).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/post-13$/);

  await page.goBack();
  await expect(page).toHaveURL(/\/#post-index$/);
  await expect(page.locator("article.post-card")).toHaveCount(24);
  await more.click();
  await expect(page.locator("article.post-card")).toHaveCount(26);
  await expect(more).toHaveCount(0);

  await article.click();
  await page.goBack();
  await expect(page.locator("article.post-card")).toHaveCount(26);
  await expect(more).toHaveCount(0);
});

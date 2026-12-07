import type { Page } from "@playwright/test";
import { expect, test } from "./fixture";

async function expectPageFits(page: Page) {
  const horizontalOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(horizontalOverflow).toBeLessThanOrEqual(1);
}

async function fillComment(page: Page, body: string) {
  await page.getByLabel("Name", { exact: true }).fill("Alex Reader");
  await page.getByLabel("Email", { exact: true }).fill("alex@example.org");
  await page.getByLabel("Comment", { exact: true }).fill(body);
}

test.describe("server-rendered navigation", () => {
  test.use({ javaScriptEnabled: false });

  test("opens articles and discussions from the first twelve posts", async ({ page, api }) => {
    await page.goto("/");
    const links = page.locator('a[href^="/post-"]').filter({ hasText: /Letter number/i });
    await expect(links).toHaveCount(12);
    expect(api.pageOffsets).toEqual([0]);
    await expectPageFits(page);

    await links.filter({ hasText: /^Letter number 2$/i }).click();
    await expect(page).toHaveURL(/\/post-2$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(/Letter number 2/i);
    await expect(page.getByText("The full text of letter 2.", { exact: true })).toBeVisible();
    await expectPageFits(page);

    await page.getByRole("link", { name: /read comments/i }).click();
    await expect(page).toHaveURL(/\/post-2-comments$/);
    await expect(page.getByText("Published response to letter 2.")).toBeVisible();
    await expectPageFits(page);
  });
});

test("preserves a draft typed before the comment form hydrates", async ({ page, api }) => {
  const scripts = Promise.withResolvers<void>();
  await page.route("**/_next/static/**/*.js", async (route) => {
    await scripts.promise;
    await route.continue();
  });
  const button = page.getByRole("button", { name: "Post comment" });
  const body = "Typed while the form loads.";
  try {
    await page.goto("/post-4-comments", { waitUntil: "commit" });
    await expect(button).toHaveJSProperty("disabled", true);
    await expect(page.getByRole("status")).toContainText(/posting requires javascript/i);
    await fillComment(page, body);
    await page.getByLabel("Email", { exact: true }).press("Enter");
    await expect(page.getByLabel("Comment", { exact: true })).toHaveValue(body);
    expect(api.submissions).toHaveLength(0);
  } finally {
    scripts.resolve();
  }
  await expect(button).toBeEnabled();
  await button.click();
  await expect(page.getByRole("region", { name: "Reader comments" }).getByText(body)).toBeVisible();
  expect(api.submissions).toHaveLength(1);
});

test("recovers from a failed first page using the error boundary", async ({ page, api }) => {
  api.failNextPageAt = 0;
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /couldn’t load this page/i })).toBeVisible();
  await page.getByRole("button", { name: /try again/i }).click();
  await expect(page.getByRole("link", { name: /^Letter number 12$/i })).toBeVisible();
  expect(api.pageOffsets).toEqual([0, 0]);
});

test("appends complete and final partial pages, retrying at the failed offset", async ({ page, api }) => {
  api.failNextPageAt = 12;
  await page.goto("/");
  const links = page.locator('a[href^="/post-"]').filter({ hasText: /Letter number/i });
  const more = page.getByRole("button", { name: "Show More" });
  await expect(links).toHaveCount(12);
  await more.click();
  const retry = page.getByRole("button", { name: /try again/i });
  await expect(retry).toBeVisible();
  await expect(links).toHaveCount(12);
  await retry.click();
  await expect(links).toHaveCount(24);
  await more.click();
  await expect(links).toHaveCount(26);
  expect(await links.evaluateAll(items => items.map(item => item.getAttribute("href")))).toEqual(
    Array.from({ length: 26 }, (_, index) => `/post-${index + 1}`),
  );
  await expect(more).toHaveCount(0);
  await expect(page.getByText("End of the collection")).toBeVisible();
  expect(api.pageOffsets).toEqual([0, 12, 12, 24]);
});

test("returns HTTP 404 for malformed routes and missing articles or discussions", async ({ page }) => {
  for (const path of ["/post-0", "/post-01-comments", "/post-1-notes", "/post-1/comments", "/post-999", "/post-999-comments"]) {
    const response = await page.goto(path);
    expect(response?.status(), path).toBe(404);
  }
});

test("keeps a failed draft and sends the corrected form to the nested comments resource", async ({ page, api }) => {
  await page.goto("/post-4-comments");
  const submit = page.getByRole("button", { name: "Post comment", exact: true });
  const body = "A thought about this letter.";
  await submit.click();
  const name = page.getByLabel("Name", { exact: true });
  const email = page.getByLabel("Email", { exact: true });
  const comment = page.getByLabel("Comment", { exact: true });
  await expect(name).toBeFocused();
  await expect(name).toHaveAccessibleDescription("Enter your name.");
  await expect(name).toHaveAttribute("aria-invalid", "true");
  await expect(page.getByText("Enter your name.", { exact: true })).toBeVisible();
  await fillComment(page, "   ");
  await submit.click();
  await expect(comment).toBeFocused();
  await expect(comment).toHaveAccessibleDescription("Write a comment.");
  await expect(name).toHaveAttribute("aria-invalid", "false");
  await expect(name).toHaveAccessibleDescription("");
  await page.getByLabel("Comment", { exact: true }).fill(body);
  await page.getByLabel("Email", { exact: true }).fill("invalid");
  await submit.click();
  await expect(email).toBeFocused();
  await expect(email).toHaveAccessibleDescription(/enter an email address/i);
  expect(api.submissions).toHaveLength(0);

  await page.getByLabel("Email", { exact: true }).fill("alex@example.org");
  api.failNextComment = true;
  await submit.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("status")).toContainText(/try again/i);
  await expect(submit).toBeFocused();
  await expect(page.getByLabel("Name", { exact: true })).toHaveValue("Alex Reader");
  await expect(page.getByLabel("Email", { exact: true })).toHaveValue("alex@example.org");
  await expect(page.getByLabel("Comment", { exact: true })).toHaveValue(body);
  const comments = page.getByRole("region", { name: "Reader comments" });
  await expect(comments.getByText(body, { exact: true })).toHaveCount(0);

  await submit.click();
  await expect(comments.getByText(body, { exact: true })).toBeVisible();
  await expect(page.getByLabel("Comment", { exact: true })).toHaveValue("");
  const upstreamSubmission = {
    postId: 4,
    contentType: expect.stringContaining("application/json"),
    payload: { name: "Alex Reader", email: "alex@example.org", body, postId: 4 },
  };
  expect(api.submissions).toEqual([upstreamSubmission, upstreamSubmission]);
});

test("blocks duplicate submissions and keeps both confirmed comments in the correct tab and discussion", async ({ page, context, api }) => {
  await page.goto("/post-3-comments");
  const first = "First response in this tab.";
  const second = "Second response in this tab.";
  const published = "Published response to letter 3.";
  const submit = page.getByRole("button", { name: "Post comment", exact: true });
  const gate = Promise.withResolvers<void>();
  api.commentGate = gate.promise;
  await fillComment(page, first);
  try {
    await submit.dblclick();
    const pending = page.getByRole("button", { name: /posting/i });
    await expect(pending).toBeDisabled();
    await expect(pending).toBeFocused();
    await page.keyboard.press("Enter");
    await expect.poll(() => api.submissions.length).toBe(1);
  } finally {
    gate.resolve();
  }
  await expect(page.getByText(first, { exact: true })).toBeVisible();
  await fillComment(page, second);
  await submit.click();
  await expect(page.getByText(second, { exact: true })).toBeVisible();
  expect(api.submissions).toHaveLength(2);

  const comments = page.getByText(first, { exact: true })
    .or(page.getByText(second, { exact: true }))
    .or(page.getByText(published, { exact: true }));
  await expect(comments).toHaveText([second, first, published]);
  await page.reload();
  await expect(comments).toHaveText([second, first, published]);

  await page.goto("/post-2-comments");
  await expect(page.getByText("Published response to letter 2.")).toBeVisible();
  await expect(comments).toHaveCount(0);
  await page.goto("/post-3-comments");
  await expect(comments).toHaveText([second, first, published]);

  const separateTab = await context.newPage();
  await separateTab.goto("/post-3-comments");
  await expect(separateTab.getByText(published, { exact: true })).toBeVisible();
  await expect(separateTab.getByText(first, { exact: true })).toHaveCount(0);
  await expect(separateTab.getByText(second, { exact: true })).toHaveCount(0);
});

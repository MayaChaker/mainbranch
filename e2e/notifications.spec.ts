import { expect, test } from "@playwright/test";
import { signInAsTestUser } from "./support/auth";
import { E2E_NOTIFY } from "./support/constants";

test("a post's author is told about a new comment, and the bell clears once read", async ({ page: readerPage, context }, testInfo) => {
  let page = readerPage;
  const { author, reader, post } = E2E_NOTIFY[testInfo.project.name as "desktop" | "mobile"];
  const text = `Nice one from ${reader.name} ${Date.now()}`;

  // A reader comments on the author's post.
  await signInAsTestUser(context, reader);
  await page.goto(`/blogs/${post.slug}`);
  await page.getByRole("textbox", { name: "Your comment" }).fill(text);
  const saved = page.waitForResponse((r) => r.url().includes("/comments") && r.request().method() === "POST");
  await page.getByRole("button", { name: "Comment", exact: true }).click();
  expect((await saved).status()).toBe(201);

  // The author sees it on the bell. The reader's page is closed first: left
  // open, it can refresh its session and write the reader's cookie back.
  await readerPage.close();
  await context.clearCookies();
  await signInAsTestUser(context, author);
  page = await context.newPage();
  await page.goto("/blogs");
  const banner = page.getByRole("banner");
  // At least one: a retry on the same server can leave more.
  await banner.getByRole("link", { name: /^Notifications, \d+ unread$/ }).click();

  await expect(page).toHaveURL("/notifications");
  // Newest first, so a retry's older notifications come after this one.
  const item = page.getByRole("link", { name: new RegExp(`${reader.name} commented on your post ${post.title}`) }).first();
  await expect(item).toBeVisible();
  await expect(banner.getByRole("link", { name: "Notifications", exact: true })).toBeVisible();

  // The notification leads to the comments.
  await item.click();
  await expect(page).toHaveURL(`/blogs/${post.slug}#comments`);
  await expect(page.getByText(text)).toBeVisible();
});

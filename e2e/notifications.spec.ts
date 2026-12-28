import { expect, test } from "@playwright/test";
import { signInAsTestUser } from "./support/auth";
import { E2E_NOTIFY } from "./support/constants";

test("a post's author is told about a new comment, and the bell clears once read", async ({ page, context }, testInfo) => {
  const { author, reader, post } = E2E_NOTIFY[testInfo.project.name as "desktop" | "mobile"];
  const text = `Nice one from ${reader.name} ${Date.now()}`;

  // A reader comments on the author's post.
  await signInAsTestUser(context, reader);
  await page.goto(`/blogs/${post.slug}`);
  await page.getByRole("textbox", { name: "Your comment" }).fill(text);
  const saved = page.waitForResponse((r) => r.url().includes("/comments") && r.request().method() === "POST");
  await page.getByRole("button", { name: "Comment", exact: true }).click();
  expect((await saved).status()).toBe(201);

  // The author sees it on the bell.
  await context.clearCookies();
  await signInAsTestUser(context, author);
  await page.goto("/blogs");
  const banner = page.getByRole("banner");
  await banner.getByRole("link", { name: "Notifications, 1 unread" }).click();

  await expect(page).toHaveURL("/notifications");
  const item = page.getByRole("link", { name: new RegExp(`${reader.name} commented on your post ${post.title}`) });
  await expect(item).toBeVisible();
  await expect(banner.getByRole("link", { name: "Notifications", exact: true })).toBeVisible();

  // The notification leads to the comments.
  await item.click();
  await expect(page).toHaveURL(`/blogs/${post.slug}#comments`);
  await expect(page.getByText(text)).toBeVisible();
});

import { expect, test } from "@playwright/test";
import { signInAsTestUser } from "./support/auth";
import { E2E_POST, E2E_SECOND_POST } from "./support/constants";

test("a signed-out reader is asked to sign in before saving", async ({ page }) => {
  await page.goto(`/blogs/${E2E_POST.slug}`);
  await page.getByRole("link", { name: "Sign in to save" }).click();

  await expect(page).toHaveURL(`/signin?callbackUrl=${encodeURIComponent(`/blogs/${E2E_POST.slug}`)}`);
});

test("a developer saves a post, finds it in bookmarks and removes it", async ({ page, context }, testInfo) => {
  // Desktop and mobile share one database, so each project saves its own post.
  const post = testInfo.project.name === "mobile" ? E2E_SECOND_POST : E2E_POST;
  await signInAsTestUser(context);
  await page.goto(`/blogs/${post.slug}`);

  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByRole("button", { name: "Saved" })).toHaveAttribute("aria-pressed", "true");

  // The saved state comes from the server, not from the cached page.
  await page.reload();
  await expect(page.getByRole("button", { name: "Saved" })).toBeVisible();

  await page.goto("/bookmarks");
  const main = page.getByRole("main");
  await expect(main.getByRole("link", { name: post.title })).toBeVisible();

  await main.getByRole("button", { name: `Remove bookmark: ${post.title}` }).click();
  await expect(main.getByRole("link", { name: post.title })).toHaveCount(0);
});

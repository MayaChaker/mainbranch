import { expect, test } from "@playwright/test";
import { signInAsTestUser } from "./support/auth";
import { E2E_POST } from "./support/constants";

const url = `/blogs/${E2E_POST.slug}`;

test("a post page shows the post and its Markdown safely", async ({ page }) => {
  const dialogs: string[] = [];
  page.on("dialog", (dialog) => {
    dialogs.push(dialog.message());
    void dialog.dismiss();
  });

  await page.goto(url);

  await expect(page.getByRole("heading", { level: 1, name: E2E_POST.title })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "Hello" })).toBeVisible();
  await expect(page.locator("article script")).toHaveCount(0);
  expect(dialogs).toEqual([]);
});

test("an unknown post shows the not-found page", async ({ page }) => {
  const response = await page.goto("/blogs/does-not-exist");
  expect(response?.status()).toBe(404);
  await expect(page.getByText("This post does not exist").filter({ visible: true })).toBeVisible();
});

test("a signed-out reader is asked to sign in before commenting", async ({ page }) => {
  await page.goto(url);

  await expect(page.getByRole("textbox", { name: "Your comment" })).toHaveCount(0);
  await page.getByRole("link", { name: "Sign in to comment" }).click();

  await expect(page).toHaveURL(`/signin?callbackUrl=${encodeURIComponent(`${url}#comments`)}`);
});

test("a signed-in developer comments and deletes the comment", async ({ page, context }, testInfo) => {
  const text = `Nice post from ${testInfo.project.name} ${Date.now()}`;
  await signInAsTestUser(context);
  await page.goto(url);

  await page.getByRole("textbox", { name: "Your comment" }).fill(text);
  await page.getByRole("button", { name: "Comment", exact: true }).click();

  const comment = page.getByRole("listitem").filter({ hasText: text });
  await expect(comment).toBeVisible();

  await page.reload();
  await expect(comment).toBeVisible();

  await comment.getByRole("button", { name: "Delete" }).click();
  await expect(comment).toHaveCount(0);
});

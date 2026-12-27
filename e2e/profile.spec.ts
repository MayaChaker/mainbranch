import { expect, test } from "@playwright/test";
import { signInAsTestUser } from "./support/auth";
import { E2E_POST, E2E_USER } from "./support/constants";

const url = `/profile/${E2E_USER.username}`;

test("a profile shows the developer and their posts", async ({ page }) => {
  await page.goto(url);

  await expect(page.getByRole("heading", { level: 1, name: E2E_USER.name })).toBeVisible();
  await expect(page.getByText(`@${E2E_USER.username}`)).toBeVisible();
  await expect(page.getByRole("link", { name: E2E_POST.title })).toBeVisible();
  await expect(page.getByRole("link", { name: "Edit profile" })).toHaveCount(0);
});

test("the owner sees the edit link", async ({ page, context }) => {
  await signInAsTestUser(context);
  await page.goto(url);

  await expect(page.getByRole("link", { name: "Edit profile" })).toHaveAttribute("href", "/settings");
});

test("the author name on a post opens the profile", async ({ page }) => {
  await page.goto(`/blogs/${E2E_POST.slug}`);
  await page.getByRole("main").getByRole("link", { name: E2E_USER.name }).first().click();

  await expect(page).toHaveURL(url);
});

test("an unknown username shows the not-found page", async ({ page }) => {
  const response = await page.goto("/profile/nobody-here");
  expect(response?.status()).toBe(404);
  await expect(page.getByText("This developer does not exist").filter({ visible: true })).toBeVisible();
});

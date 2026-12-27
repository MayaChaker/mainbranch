import { expect, test } from "@playwright/test";
import { signInAsTestUser } from "./support/auth";
import { E2E_POST } from "./support/constants";

test("the dashboard shows the signed-in developer's own content", async ({ page, context }) => {
  await signInAsTestUser(context);
  await page.goto("/dashboard");
  const main = page.getByRole("main");

  await expect(main.getByRole("heading", { level: 1, name: "Welcome back, Test" })).toBeVisible();
  await expect(main.getByRole("link", { name: /Published posts/ })).toBeVisible();
  await expect(main.getByRole("link", { name: E2E_POST.title, exact: true }).first()).toBeVisible();
  await expect(main.getByRole("link", { name: `Edit ${E2E_POST.title}` })).toHaveAttribute("href", `/blogs/${E2E_POST.slug}/edit`);
  // The test user has no bio, so the dashboard asks to complete the profile.
  await expect(main.getByRole("heading", { name: "Complete your profile" })).toBeVisible();
});

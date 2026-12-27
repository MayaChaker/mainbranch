import { expect, test } from "@playwright/test";
import { signInAsTestUser } from "./support/auth";
import { E2E_SETTINGS_USERS, E2E_USER } from "./support/constants";

test("a developer edits their profile and sees it on the public page", async ({ page, context }, testInfo) => {
  const user = E2E_SETTINGS_USERS[testInfo.project.name === "mobile" ? "mobile" : "desktop"];
  const newUsername = `${user.username}-2`;
  await signInAsTestUser(context, user);
  await page.goto("/settings");
  const main = page.getByRole("main");

  await expect(main.getByText(user.email)).toBeVisible();

  // A username someone else has: the server answers 409 and nothing is saved.
  await main.getByRole("textbox", { name: /Username/ }).fill(E2E_USER.username);
  await main.getByRole("button", { name: "Save changes" }).click();
  await expect(main.getByText("This username is taken. Try another one.")).toBeVisible();

  await main.getByRole("textbox", { name: /Username/ }).fill(newUsername);
  await main.getByRole("textbox", { name: /Bio/ }).fill("I write about testing.");
  const skill = main.getByRole("button", { name: "#testing" });
  if ((await skill.getAttribute("aria-pressed")) !== "true") await skill.click();
  await main.getByRole("button", { name: "Save changes" }).click();
  await expect(main.getByRole("status")).toContainText("Saved.");

  await main.getByRole("link", { name: "View your profile" }).click();
  await expect(page).toHaveURL(`/profile/${newUsername}`);
  await expect(page.getByText("I write about testing.")).toBeVisible();
  await expect(page.getByRole("list", { name: "Skills" })).toContainText("#testing");
});

test("the settings form shows what is wrong", async ({ page, context }, testInfo) => {
  const user = E2E_SETTINGS_USERS[testInfo.project.name === "mobile" ? "mobile" : "desktop"];
  await signInAsTestUser(context, user);
  await page.goto("/settings");
  const main = page.getByRole("main");

  await main.getByRole("textbox", { name: /Username/ }).fill("no spaces allowed");
  await main.getByRole("button", { name: "Save changes" }).click();

  await expect(main.getByText("Use 3 to 20 lowercase letters, numbers or dashes.")).toBeVisible();
  await expect(main.getByRole("alert")).toHaveText("Check the fields marked in red.");
});

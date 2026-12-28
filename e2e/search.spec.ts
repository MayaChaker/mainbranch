import { expect, test } from "@playwright/test";
import { E2E_POST, E2E_STORY, E2E_USER } from "./support/constants";

test("one search finds posts, news, communities and developers", async ({ page }) => {
  await page.goto("/search");
  await expect(page.getByText("Type a word to find posts, news, communities and developers.")).toBeVisible();

  await page.getByRole("searchbox", { name: "Search MainBranch" }).filter({ visible: true }).last().fill("test");
  await page.getByRole("button", { name: "Search", exact: true }).click();

  await expect(page).toHaveURL("/search?q=test");
  await expect(page.getByRole("link", { name: new RegExp(E2E_POST.title) })).toBeVisible();
  await expect(page.getByRole("link", { name: new RegExp(E2E_STORY.title) })).toBeVisible();
  await expect(page.getByRole("link", { name: new RegExp(E2E_USER.name) }).filter({ hasText: `@${E2E_USER.username}` })).toBeVisible();
});

test("a search with no results says so", async ({ page }) => {
  await page.goto("/search?q=zzzz-nothing-here");

  await expect(page.getByText("No results for “zzzz-nothing-here”")).toBeVisible();
});

test("the navbar search opens the search page", async ({ page, isMobile }) => {
  test.skip(isMobile, "On phones the search is inside the menu.");
  await page.goto("/");

  await page.getByRole("banner").getByRole("searchbox", { name: "Search MainBranch" }).fill("react");
  await page.keyboard.press("Enter");

  await expect(page).toHaveURL("/search?q=react");
  await expect(page.getByRole("heading", { level: 1, name: "Search" })).toBeVisible();
});

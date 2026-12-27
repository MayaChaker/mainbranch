import { expect, test } from "@playwright/test";
import { E2E_POST } from "./support/constants";

const main = (page: import("@playwright/test").Page) => page.getByRole("main");

test("lists posts and finds one by search", async ({ page }) => {
  await page.goto("/blogs");
  await expect(main(page).getByRole("link", { name: E2E_POST.title })).toBeVisible();

  await main(page).getByRole("searchbox", { name: "Search posts" }).fill("comment flow");
  await main(page).getByRole("button", { name: "Search" }).click();

  await expect(page).toHaveURL(/\/blogs\?search=comment\+flow/);
  await expect(main(page).getByRole("link", { name: E2E_POST.title })).toBeVisible();
});

test("filters by topic and removes the filter", async ({ page }) => {
  await page.goto("/blogs");
  await main(page).getByRole("combobox", { name: "Topic" }).selectOption("python");
  await main(page).getByRole("button", { name: "Search" }).click();

  await expect(page).toHaveURL("/blogs?topic=python");
  await expect(main(page).getByText("No posts match these filters").filter({ visible: true })).toBeVisible();

  await main(page).getByRole("link", { name: "Remove filter #python" }).click();
  await expect(page).toHaveURL("/blogs");
  await expect(main(page).getByRole("link", { name: E2E_POST.title })).toBeVisible();
});

test("filters survive opening a post and going back", async ({ page }) => {
  await page.goto("/blogs?topic=react&community=react");
  await main(page).getByRole("link", { name: E2E_POST.title }).click();
  await expect(page).toHaveURL(`/blogs/${E2E_POST.slug}`);

  await page.goBack();
  await expect(page).toHaveURL("/blogs?topic=react&community=react");
  await expect(main(page).getByRole("combobox", { name: "Topic" })).toHaveValue("react");
});

test("a broken query goes back to all posts", async ({ page }) => {
  await page.goto("/blogs?topic=cobol");
  await expect(page).toHaveURL("/blogs");
});

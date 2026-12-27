import { expect, test } from "@playwright/test";
import { signInAsTestUser } from "./support/auth";

test("a developer writes, edits and deletes a post", async ({ page, context }, testInfo) => {
  const title = `Shipping from the ${testInfo.project.name} browser ${Date.now()}`;
  await signInAsTestUser(context);

  // Posts live in communities the author joined.
  await page.goto("/communities/nextjs");
  const join = page.getByRole("button", { name: /^Join / });
  const leave = page.getByRole("button", { name: /^Leave / });
  await expect(join.or(leave)).toBeVisible();
  if (await join.isVisible()) {
    await join.click();
    await expect(leave).toBeVisible();
  }

  await page.goto("/create");
  await page.getByRole("combobox", { name: "Community" }).selectOption({ label: "Next.js" });
  await page.getByRole("textbox", { name: "Title" }).fill(title);
  await page.getByRole("textbox", { name: /^Summary/ }).fill("A post written by the end-to-end test.");
  await page.getByRole("textbox", { name: /^Post/ }).fill("## Steps\n\n1. Write\n2. Publish\n\n```ts\nconst done = true;\n```");
  await page.getByRole("button", { name: "#nextjs" }).click();
  await page.getByRole("button", { name: "Publish post" }).click();

  await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "Steps" })).toBeVisible();
  const postUrl = page.url();

  await page.getByRole("link", { name: "Edit post" }).click();
  await page.getByRole("textbox", { name: "Title" }).fill(`${title} (edited)`);
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("heading", { level: 1, name: `${title} (edited)` })).toBeVisible();
  expect(page.url()).toBe(postUrl);

  await page.getByRole("link", { name: "Edit post" }).click();
  await page.getByRole("button", { name: "Delete post" }).click();
  await page.getByRole("button", { name: "Yes, delete it" }).click();
  await expect(page).toHaveURL("/blogs");

  const response = await page.goto(postUrl);
  expect(response?.status()).toBe(404);
});

test("the form shows what is wrong without losing the text", async ({ page, context }) => {
  await signInAsTestUser(context);
  await page.goto("/communities/react");
  const join = page.getByRole("button", { name: /^Join / });
  const leave = page.getByRole("button", { name: /^Leave / });
  await expect(join.or(leave)).toBeVisible();
  if (await join.isVisible()) await join.click();

  await page.goto("/create");
  await page.getByRole("textbox", { name: "Title" }).fill("Hi");
  await page.getByRole("button", { name: "Publish post" }).click();

  await expect(page.getByText("Give the post a title of at least 5 characters.")).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Title" })).toHaveValue("Hi");
});

test("a signed-out visitor cannot open the editor", async ({ page }) => {
  await page.goto("/create");
  await expect(page).toHaveURL(`/signin?callbackUrl=${encodeURIComponent("/create")}`);
});

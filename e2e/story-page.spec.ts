import { expect, test } from "@playwright/test";
import { signInAsTestUser } from "./support/auth";
import { E2E_STORY } from "./support/constants";

const url = `/news/${E2E_STORY.id}`;

test("a story page shows the story, its notes and official resources", async ({ page }) => {
  await page.goto(url);

  await expect(page.getByRole("heading", { level: 1, name: E2E_STORY.title })).toBeVisible();
  await expect(page.getByText(E2E_STORY.summary)).toBeVisible();

  const notes = page.getByRole("region", { name: "What it means" });
  await expect(notes.getByText("AI summary · check the source")).toBeVisible();
  await expect(notes.getByText(E2E_STORY.insights.meaning)).toBeVisible();
  await expect(notes.getByText(E2E_STORY.insights.advice[0].action)).toBeVisible();

  const resources = page.getByRole("region", { name: "Official resources" });
  await expect(resources.getByRole("link", { name: /Next\.js documentation/ })).toHaveAttribute("href", "https://nextjs.org/docs");
});

test("an unknown story shows the not-found page", async ({ page }) => {
  const response = await page.goto("/news/665f00000000000000000999");
  expect(response?.status()).toBe(404);
  await expect(page.getByText("This story does not exist").filter({ visible: true })).toBeVisible();
});

test("a signed-out reader is asked to sign in before joining the discussion", async ({ page }) => {
  await page.goto(url);

  await expect(page.getByRole("textbox", { name: "Your comment" })).toHaveCount(0);
  await page.getByRole("link", { name: "Sign in to comment" }).click();

  await expect(page).toHaveURL(`/signin?callbackUrl=${encodeURIComponent(`${url}#discussion`)}`);
});

test("a signed-in developer comments, replies, and deletes the thread", async ({ page, context }, testInfo) => {
  const text = `Good release from ${testInfo.project.name} ${Date.now()}`;
  const replyText = `Agreed, ${testInfo.project.name}`;
  await signInAsTestUser(context);
  await page.goto(url);

  // Wait for the server's answer, not only for the text on screen: the text is
  // also in the box while it is being sent.
  const saved = () => page.waitForResponse((r) => r.url().endsWith(`/api/news/${E2E_STORY.id}/comments`) && r.request().method() === "POST");

  await page.getByRole("textbox", { name: "Your comment" }).fill(text);
  const commentSaved = saved();
  await page.getByRole("button", { name: "Comment", exact: true }).click();
  expect((await commentSaved).status()).toBe(201);
  const thread = page.locator("#discussion > ul > li").filter({ hasText: text });
  await expect(thread).toBeVisible();

  await thread.getByRole("button", { name: "Reply to Test Developer" }).first().click();
  const replyBox = thread.getByRole("textbox", { name: "Reply to Test Developer" });
  await replyBox.fill(replyText);
  const replySaved = saved();
  await thread.getByRole("button", { name: "Reply", exact: true }).click();
  expect((await replySaved).status()).toBe(201);
  await expect(replyBox).toHaveCount(0);
  await expect(thread.getByText(replyText)).toBeVisible();

  // The reply is still there after a reload: it was saved, under its comment.
  await page.reload();
  await expect(thread.getByText(replyText)).toBeVisible();

  // Deleting the comment deletes its reply too.
  await thread.getByRole("button", { name: "Delete your comment" }).first().click();
  await expect(page.getByText(text)).toHaveCount(0);
  await expect(page.getByText(replyText)).toHaveCount(0);
});

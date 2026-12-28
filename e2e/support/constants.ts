// Used only by the E2E server and tests, against a temporary in-memory database.
export const E2E_AUTH_SECRET = "e2e-only-secret-for-the-temporary-test-database";
export const E2E_PORT = 3100;

export const E2E_USER = {
  id: "665f00000000000000000001",
  name: "Test Developer",
  email: "test.developer@example.com",
  username: "test-developer",
};

export const E2E_POST = {
  title: "Testing a comment flow",
  slug: "testing-a-comment-flow",
  excerpt: "A post that exists only in the end-to-end database.",
  content: "## Hello\n\nThis post has **Markdown** and <script>alert(1)</script> raw HTML.",
  topics: ["react", "testing"] as ("react" | "testing")[],
};

// One account per project for the settings test, which changes the profile.
// The shared E2E_USER stays untouched, so other tests can rely on it.
export const E2E_SETTINGS_USERS = {
  desktop: { id: "665f00000000000000000011", name: "Desktop Settings", email: "desktop.settings@example.com", username: "desktop-settings" },
  mobile: { id: "665f00000000000000000012", name: "Mobile Settings", email: "mobile.settings@example.com", username: "mobile-settings" },
};

// A second post, so desktop and mobile can each bookmark their own post at the same time.
export const E2E_SECOND_POST = {
  title: "Notes on saving posts for later",
  slug: "notes-on-saving-posts-for-later",
  excerpt: "Another post that exists only in the end-to-end database.",
  content: "A short post used by the bookmark tests.",
  topics: ["testing"] as "testing"[],
};

// A news story with notes, for the story page tests. No image, so the page
// never loads anything from outside sites.
export const E2E_STORY = {
  id: "665f00000000000000000101",
  url: "https://nextjs.org/blog/e2e-story",
  title: "Next.js ships a test release",
  summary: "A story that exists only in the end-to-end database.",
  image: null,
  sourceId: "nextjs-blog",
  sourceName: "Next.js Blog",
  topic: "nextjs",
  community: "nextjs",
  label: "official" as const,
  insights: {
    meaning: "A test release with nothing real in it.",
    advice: [{ audience: "If you write E2E tests", action: "Check that the notes show on the page." }],
    pros: ["Easy to test"],
    cons: ["Not a real release"],
    resourceIds: ["nextjs-docs"],
    model: "claude-code",
  },
};

// Notifications: per project, an author with a post and a reader who comments
// on it, so desktop and mobile never count each other's notifications.
const notifyPair = (project: "desktop" | "mobile", n: number) => ({
  author: { id: `665f0000000000000000002${n}`, name: `${project} Author`, email: `${project}.author@example.com`, username: `${project}-author` },
  reader: { id: `665f0000000000000000003${n}`, name: `${project} Reader`, email: `${project}.reader@example.com`, username: `${project}-reader` },
  post: {
    title: `A ${project} post with replies`,
    slug: `a-${project}-post-with-replies`,
    excerpt: "A post that gets a comment in the notification test.",
    content: "This post exists only in the end-to-end database.",
    topics: ["testing"] as "testing"[],
  },
});
export const E2E_NOTIFY = { desktop: notifyPair("desktop", 1), mobile: notifyPair("mobile", 2) };

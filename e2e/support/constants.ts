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

// A second post, so desktop and mobile can each bookmark their own post at the same time.
export const E2E_SECOND_POST = {
  title: "Notes on saving posts for later",
  slug: "notes-on-saving-posts-for-later",
  excerpt: "Another post that exists only in the end-to-end database.",
  content: "A short post used by the bookmark tests.",
  topics: ["testing"] as "testing"[],
};

import type { Topic } from "@/constants/topics";
import type { SeedCommunity } from "@/lib/seed-communities";

type SeedPost = {
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  topics: Topic[];
  communitySlug: string;
  authorEmail: string;
  coverImage: string;
};
type SeedAuthor = {
  name: string;
  email: string;
  username: string;
  headline: string;
  bio: string;
  skills: string[];
  image: string;
};

// Demo accounts for the development database only (production refuses the seed).
// Their pictures are illustrations, not photos of real people.
export const DEMO_AUTHORS: SeedAuthor[] = [
  { name: "MainBranch Team", email: "team@example.com", username: "mainbranch-team", headline: "Sample content for development", bio: "This account holds sample posts created by the seed script.", skills: ["nextjs", "mongodb"], image: "/seed/avatars/mainbranch-team.svg" },
  { name: "Sara Khalil", email: "sara@example.com", username: "sara-khalil", headline: "Frontend developer", bio: "Sample account.", skills: ["react", "nextjs"], image: "/seed/avatars/sara-khalil.svg" },
  { name: "Omar Saad", email: "omar@example.com", username: "omar-saad", headline: "DevOps engineer", bio: "Sample account.", skills: ["docker", "git"], image: "/seed/avatars/omar-saad.svg" },
  { name: "Karim Haddad", email: "karim@example.com", username: "karim-haddad", headline: "Backend developer", bio: "Sample account.", skills: ["nodejs", "mongodb"], image: "/seed/avatars/karim-haddad.svg" },
  { name: "Lea Mansour", email: "lea@example.com", username: "lea-mansour", headline: "Python developer", bio: "Sample account.", skills: ["python", "django"], image: "/seed/avatars/lea-mansour.svg" },
];

export const COMMUNITIES: SeedCommunity[] = [
  {
    name: "Next.js",
    slug: "nextjs",
    description: "The App Router, Server Components, caching and deploying Next.js apps.",
    topics: ["nextjs", "react", "typescript"],
  },
  {
    name: "React",
    slug: "react",
    description:
      "Components, hooks, server components and everything around React.",
    topics: ["react", "javascript", "typescript", "nextjs"],
  },
  {
    name: "Node.js Backend",
    slug: "nodejs",
    description: "APIs, databases and server-side JavaScript.",
    topics: ["nodejs", "express", "mongodb", "javascript"],
  },
  {
    name: "Python",
    slug: "python",
    description: "Python for the web, scripting and machine learning.",
    topics: ["python", "django", "machine-learning"],
  },
  {
    name: "AI & Machine Learning",
    slug: "ai",
    description: "LLMs, agents and models, and how developers build with them.",
    topics: ["machine-learning", "python"],
  },
  {
    name: "DevOps & Cloud",
    slug: "devops",
    description: "Git workflows, containers, CI/CD and deployment.",
    topics: ["devops", "docker", "aws", "git"],
  },
  {
    name: "Mobile Development",
    slug: "mobile",
    description: "Building apps with React Native and Flutter.",
    topics: ["react-native", "flutter"],
  },
  {
    name: "Career & Growth",
    slug: "career",
    description: "Learning paths, first jobs, open source and interviews.",
    topics: ["career", "open-source"],
  },
];

export const POSTS: SeedPost[] = [
  {
    title: "Why Server Components changed how I fetch data",
    slug: "server-components-data-fetching",
    authorEmail: "sara@example.com",
    coverImage: "/seed/covers/server-components-data-fetching.jpg",
    excerpt:
      "Reading data directly on the server removed a whole layer of loading states from my pages.",
    content: [
      "## The old way",
      "",
      "Every page fetched data in the browser with `useEffect` and showed a spinner first.",
      "",
      "## The new way",
      "",
      "A Server Component can be `async` and read the data before the HTML is sent:",
      "",
      "```tsx",
      "export default async function Page() {",
      "  const posts = await getLatestPosts();",
      "  return <PostList posts={posts} />;",
      "}",
      "```",
    ].join("\n"),
    topics: ["react", "nextjs"],
    communitySlug: "react",
  },
  {
    title: "Caching a MongoDB connection in serverless functions",
    slug: "caching-mongodb-connection",
    authorEmail: "karim@example.com",
    coverImage: "/seed/covers/caching-mongodb-connection.jpg",
    excerpt:
      "Without a cached connection, every request and every hot reload opens a new one.",
    content: [
      "## The problem",
      "",
      "In development, hot reload runs your modules again. Each run opened a new connection.",
      "",
      "## The fix",
      "",
      "Keep the connection and the pending promise on `globalThis`, so every request reuses them.",
    ].join("\n"),
    topics: ["nodejs", "mongodb"],
    communitySlug: "nodejs",
  },
  {
    title: "Git branching for solo developers",
    slug: "git-branching-solo",
    authorEmail: "omar@example.com",
    coverImage: "/seed/covers/git-branching-solo.jpg",
    excerpt:
      "Working alone is not a reason to push to main. Branches and pull requests keep main deployable.",
    content: [
      "## One branch per feature",
      "",
      "- `feature/auth`",
      "- `fix/bookmark-state`",
      "",
      "Each branch ends with a pull request and a preview deployment.",
    ].join("\n"),
    topics: ["git", "devops"],
    communitySlug: "devops",
  },
  {
    title: "What I learned planning a project before writing code",
    slug: "planning-before-code",
    authorEmail: "team@example.com",
    coverImage: "/seed/covers/planning-before-code.jpg",
    excerpt:
      "Routes, data model and API contract first. The code was faster to write once those were clear.",
    content: [
      "## Plan first",
      "",
      "I wrote down the users, the pages, the data and the API before opening the editor.",
      "",
      "## Result",
      "",
      "Fewer rewrites, and every decision has a reason I can explain.",
    ].join("\n"),
    topics: ["career"],
    communitySlug: "career",
  },
  {
    title: "From scripts to Django without rewriting everything",
    slug: "python-scripts-to-django",
    authorEmail: "lea@example.com",
    coverImage: "/seed/covers/python-scripts-to-django.jpg",
    excerpt:
      "I kept my old scripts as management commands and moved one feature at a time.",
    content: [
      "## Start small",
      "",
      "Each script became a Django management command, so nothing had to be rewritten at once.",
      "",
      "## Then the web part",
      "",
      "One view at a time, with tests for the old behaviour first.",
    ].join("\n"),
    topics: ["python", "django"],
    communitySlug: "python",
  },
];

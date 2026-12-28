// Where the "What's new" stories come from. Every feed here was checked by
// hand: it answers without a key and returns RSS or Atom.
export type NewsSource = {
  id: string;
  name: string;
  url: string;
  // The filter chip the story shows under on the home page.
  topic: "ai" | "nextjs" | "react" | "nodejs" | "python" | "devops" | "mobile";
  // The MainBranch community slug the story links to.
  community: string;
  // "official" is the project itself; "news" is a site that reports on it.
  kind: "official" | "news";
  // Keep alpha/beta/rc releases, labelled "preview". Off by default.
  previews?: boolean;
  // Only keep titles that match, for feeds that mix in noise.
  include?: RegExp;
  // false when the feed's description is not a summary (HN puts links there).
  summary?: false;
  // Release feeds title an entry "v2.1.358"; this puts "Claude Code" before it.
  titlePrefix?: string;
};

export const NEWS_SOURCES: NewsSource[] = [
  { id: "nextjs-blog", name: "Next.js", url: "https://nextjs.org/feed.xml", topic: "nextjs", community: "nextjs", kind: "official" },
  { id: "react-blog", name: "React", url: "https://react.dev/rss.xml", topic: "react", community: "react", kind: "official" },
  { id: "node-releases", name: "Node.js", url: "https://nodejs.org/en/feed/releases.xml", topic: "nodejs", community: "nodejs", kind: "official", previews: true },
  { id: "python-blog", name: "Python", url: "https://blog.python.org/feeds/posts/default", topic: "python", community: "python", kind: "official" },
  { id: "claude-code", name: "Anthropic", url: "https://github.com/anthropics/claude-code/releases.atom", topic: "ai", community: "ai", kind: "official", titlePrefix: "Claude Code" },
  { id: "huggingface", name: "Hugging Face", url: "https://huggingface.co/blog/feed.xml", topic: "ai", community: "ai", kind: "official" },
  { id: "openai", name: "OpenAI", url: "https://openai.com/news/rss.xml", topic: "ai", community: "ai", kind: "official" },
  { id: "google-ai", name: "Google", url: "https://blog.google/technology/ai/rss/", topic: "ai", community: "ai", kind: "official" },
  { id: "github-blog", name: "GitHub", url: "https://github.blog/feed/", topic: "devops", community: "devops", kind: "official" },
  { id: "docker-blog", name: "Docker", url: "https://www.docker.com/blog/feed/", topic: "devops", community: "devops", kind: "official" },
  { id: "react-native", name: "React Native", url: "https://github.com/facebook/react-native/releases.atom", topic: "mobile", community: "mobile", kind: "official", titlePrefix: "React Native" },
  {
    id: "hn",
    name: "Hacker News",
    url: "https://hnrss.org/frontpage",
    topic: "ai",
    community: "ai",
    kind: "news",
    summary: false,
    // The front page is about everything; keep the AI stories only.
    include: /\b(AI|LLMs?|GPT|Claude|OpenAI|Anthropic|Gemini|Llama|agents?|models?|ML)\b/i,
  },
];

// Official documentation, checked by hand, for each community. Story pages
// link only to these and to the story's own source: never to an address an
// AI wrote, which could be made up.
export type Resource = { id: string; title: string; url: string };

export const RESOURCES: Record<string, Resource[]> = {
  nextjs: [
    { id: "nextjs-docs", title: "Next.js documentation", url: "https://nextjs.org/docs" },
    { id: "nextjs-blog", title: "Next.js blog", url: "https://nextjs.org/blog" },
    { id: "nextjs-learn", title: "Learn Next.js", url: "https://nextjs.org/learn" },
  ],
  react: [
    { id: "react-learn", title: "Learn React", url: "https://react.dev/learn" },
    { id: "react-reference", title: "React API reference", url: "https://react.dev/reference/react" },
    { id: "react-blog", title: "React blog", url: "https://react.dev/blog" },
  ],
  nodejs: [
    { id: "node-docs", title: "Node.js API documentation", url: "https://nodejs.org/docs/latest/api/" },
    { id: "node-releases", title: "Node.js release schedule", url: "https://nodejs.org/en/about/previous-releases" },
    { id: "node-learn", title: "Learn Node.js", url: "https://nodejs.org/en/learn" },
  ],
  python: [
    { id: "python-docs", title: "Python documentation", url: "https://docs.python.org/3/" },
    { id: "python-whatsnew", title: "What's new in Python", url: "https://docs.python.org/3/whatsnew/index.html" },
    { id: "python-peps", title: "Python Enhancement Proposals", url: "https://peps.python.org/" },
  ],
  ai: [
    { id: "claude-docs", title: "Claude developer docs", url: "https://platform.claude.com/docs" },
    { id: "openai-docs", title: "OpenAI developer docs", url: "https://platform.openai.com/docs" },
    { id: "hf-docs", title: "Hugging Face documentation", url: "https://huggingface.co/docs" },
    { id: "hf-learn", title: "Hugging Face courses", url: "https://huggingface.co/learn" },
  ],
  devops: [
    { id: "docker-docs", title: "Docker documentation", url: "https://docs.docker.com/" },
    { id: "github-docs", title: "GitHub documentation", url: "https://docs.github.com/" },
    { id: "github-actions", title: "GitHub Actions documentation", url: "https://docs.github.com/actions" },
  ],
  mobile: [
    { id: "rn-docs", title: "React Native documentation", url: "https://reactnative.dev/docs/getting-started" },
    { id: "flutter-docs", title: "Flutter documentation", url: "https://docs.flutter.dev/" },
  ],
};

export function resourcesFor(community: string): Resource[] {
  return RESOURCES[community] ?? [];
}

import { siDocker, siNextdotjs, siNodedotjs, siPython, siReact, type SimpleIcon } from "simple-icons";

// Official logos from Simple Icons (CC0). A community without one technology
// (career, mobile) gets a plain outline icon instead of a brand.
type Brand = { kind: "brand"; icon: SimpleIcon; color: string };
type Outline = { kind: "outline"; path: string; color: string };

const BRIEFCASE = "M9 6V4.5A1.5 1.5 0 0 1 10.5 3h3A1.5 1.5 0 0 1 15 4.5V6m-11 0h16a1 1 0 0 1 1 1v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a1 1 0 0 1 1-1Zm-1 6h18";
const PHONE = "M8 2.5h8a1.5 1.5 0 0 1 1.5 1.5v16a1.5 1.5 0 0 1-1.5 1.5H8A1.5 1.5 0 0 1 6.5 20V4A1.5 1.5 0 0 1 8 2.5Zm3 16h2";

const SPARKLES = "M11 3.5 12.6 8l4.4 1.5-4.4 1.6L11 15.5l-1.6-4.4L5 9.5 9.4 8 11 3.5Zm7 10 .8 2.2 2.2.8-2.2.8L18 19.5l-.8-2.2L15 16.5l2.2-.8.8-2.2Z";

const ICONS: Record<string, Brand | Outline> = {
  react: { kind: "brand", icon: siReact, color: `#${siReact.hex}` },
  nextjs: { kind: "brand", icon: siNextdotjs, color: "#FFFFFF" },
  nodejs: { kind: "brand", icon: siNodedotjs, color: `#${siNodedotjs.hex}` },
  python: { kind: "brand", icon: siPython, color: "#FFD43B" },
  devops: { kind: "brand", icon: siDocker, color: `#${siDocker.hex}` },
  mobile: { kind: "outline", path: PHONE, color: "#A78BFA" },
  career: { kind: "outline", path: BRIEFCASE, color: "#F472B6" },
  ai: { kind: "outline", path: SPARKLES, color: "#FBBF24" },
};

const FALLBACK_COLOR = "#7BC285";

export function communityColor(slug: string) {
  return ICONS[slug]?.color ?? FALLBACK_COLOR;
}

type CommunityIconProps = {
  slug: string;
  name: string;
  size?: number;
};

export function CommunityIcon({ slug, name, size = 40 }: CommunityIconProps) {
  const entry = ICONS[slug];
  const color = entry?.color ?? FALLBACK_COLOR;
  const glyph = Math.round(size * 0.56);

  return (
    <span
      aria-hidden="true"
      className="inline-flex shrink-0 items-center justify-center rounded-md border"
      style={{
        width: size,
        height: size,
        color,
        backgroundColor: `${color}14`,
        borderColor: `${color}33`,
      }}
    >
      {entry?.kind === "brand" ? (
        <svg width={glyph} height={glyph} viewBox="0 0 24 24" fill="currentColor">
          <path d={entry.icon.path} />
        </svg>
      ) : entry?.kind === "outline" ? (
        <svg width={glyph} height={glyph} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d={entry.path} />
        </svg>
      ) : (
        <span className="font-semibold" style={{ fontSize: Math.round(size * 0.42) }}>
          {name[0]}
        </span>
      )}
    </span>
  );
}

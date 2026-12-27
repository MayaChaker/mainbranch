import Image from "next/image";

const COLORS = ["#B45309", "#0E7490", "#7C3AED", "#1D4ED8", "#BE185D", "#15803D", "#9A3412"];

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join("");
}

export function colorFor(text: string) {
  let hash = 0;
  for (const char of text) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return COLORS[hash % COLORS.length];
}

type AvatarProps = {
  name: string;
  size?: number;
  square?: boolean;
  label?: string;
  src?: string | null;
};

// The person's picture when there is one (GitHub or Google give it at sign-in),
// otherwise initials on a color picked from the name, so it never changes.
export function Avatar({ name, size = 32, square = false, label, src }: AvatarProps) {
  if (src) {
    return (
      <Image
        src={src}
        alt=""
        width={size}
        height={size}
        unoptimized
        className={`shrink-0 bg-surface-muted object-cover ${square ? "rounded-md" : "rounded-full"}`}
        style={{ width: size, height: size }}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center font-semibold text-white ${
        square ? "rounded-md" : "rounded-full"
      }`}
      style={{
        width: size,
        height: size,
        fontSize: Math.round(size * 0.38),
        backgroundColor: colorFor(name),
      }}
    >
      {label ?? initials(name)}
    </span>
  );
}

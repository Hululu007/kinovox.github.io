export interface DocHeading {
  id: string;
  level: 2 | 3;
  text: string;
}

export interface LocalizedDoc {
  title: string;
  description: string;
  content: string;
  toc: DocHeading[];
}

export interface DocPair {
  slug: string;
  zh: LocalizedDoc;
  en: LocalizedDoc;
}

export function slugifyHeading(raw: string): string {
  const plain = raw
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[*_~]/g, "")
    .trim()
    .toLowerCase();

  return (
    plain
      .replace(/[^\p{L}\p{N}\s_-]+/gu, " ")
      .trim()
      .replace(/[\s_]+/g, "-")
      .replace(/-+/g, "-") || "section"
  );
}

export function createHeadingIdTracker() {
  const seen = new Map<string, number>();
  return (text: string): string => {
    const base = slugifyHeading(text);
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    return count === 0 ? base : `${base}-${count + 1}`;
  };
}

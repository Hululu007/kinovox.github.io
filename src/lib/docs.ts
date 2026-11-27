import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { FLAT_DOC_PAGES } from "@/data/docsNav";
import {
  createHeadingIdTracker,
  type DocHeading,
  type DocPair,
  type LocalizedDoc,
} from "./doc-types";

function extractToc(markdown: string): DocHeading[] {
  const headings: DocHeading[] = [];
  const nextId = createHeadingIdTracker();
  const lines = markdown.split(/\r?\n/);
  let inCodeFence = false;

  for (const line of lines) {
    if (/^```/.test(line.trim())) {
      inCodeFence = !inCodeFence;
      continue;
    }
    if (inCodeFence) continue;
    const match = /^(#{2,3})\s+(.+?)\s*$/.exec(line);
    if (!match) continue;
    const level = match[1].length as 2 | 3;
    const text = match[2].replace(/\s+#+\s*$/, "").trim();
    headings.push({
      id: nextId(text),
      level,
      text: text.replace(/`([^`]+)`/g, "$1"),
    });
  }

  return headings;
}

function readLocaleDoc(locale: "zh" | "en", slug: string): LocalizedDoc {
  const filePath = path.join(process.cwd(), "content", "docs", locale, `${slug}.md`);
  const raw = fs.readFileSync(filePath, "utf-8");
  const parsed = matter(raw);
  const data = parsed.data as { title?: string; description?: string };
  return {
    title: data.title ?? slug,
    description: data.description ?? "",
    content: parsed.content.trim(),
    toc: extractToc(parsed.content),
  };
}

export function getAllDocSlugs(): string[] {
  return FLAT_DOC_PAGES.map((item) => item.slug);
}

export function loadDocPair(slug: string): DocPair {
  return {
    slug,
    zh: readLocaleDoc("zh", slug),
    en: readLocaleDoc("en", slug),
  };
}

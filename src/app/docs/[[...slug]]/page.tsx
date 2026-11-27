import { DocPageClient } from "@/components/DocPageClient";
import { getAllDocSlugs, loadDocPair } from "@/lib/docs";

export function generateStaticParams() {
  return getAllDocSlugs().map((slug) => ({
    slug: slug === "index" ? [] : [slug],
  }));
}

export default async function DocsPage({
  params,
}: {
  params: Promise<{ slug?: string[] }>;
}) {
  const resolved = await params;
  const slugKey = resolved.slug && resolved.slug.length > 0 ? resolved.slug[0] : "index";
  const data = loadDocPair(slugKey);
  return <DocPageClient data={data} />;
}

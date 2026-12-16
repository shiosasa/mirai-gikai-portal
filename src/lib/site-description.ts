function decodeBasicHtmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/g, "'");
}

/**
 * HTML文字列から <meta name="description"> または <meta property="og:description"> を抽出する純粋関数。
 */
export function extractMetaDescription(html: string): string | null {
  if (!html) return null;
  const metaTags = html.match(/<meta\b[^>]*>/gi) ?? [];

  let ogDescription: string | null = null;
  for (const tag of metaTags) {
    const nameMatch = tag.match(/\bname\s*=\s*["']([^"']+)["']/i);
    const propMatch = tag.match(/\bproperty\s*=\s*["']([^"']+)["']/i);
    const contentMatch = tag.match(/\bcontent\s*=\s*["']([^"']*)["']/i);
    if (!contentMatch) continue;

    const key = (nameMatch?.[1] ?? propMatch?.[1] ?? "").toLowerCase();
    const value = decodeBasicHtmlEntities(contentMatch[1]).trim();
    if (!value) continue;

    if (key === "description") {
      return value;
    }
    if (key === "og:description" && !ogDescription) {
      ogDescription = value;
    }
  }

  return ogDescription;
}

/**
 * 自治体名と機能タグから定型の紹介文を生成する純粋関数。
 */
export function buildFallbackSiteDescription(
  municipality: string,
  tags: readonly string[]
): string {
  const target = municipality.trim() || "地域";
  const base = `${target}の議会情報や議案をわかりやすく可視化する地域版みらい議会です。`;
  const cleanTags = tags.map((t) => t.trim()).filter(Boolean);
  if (cleanTags.length === 0) {
    return base;
  }
  return `${base}${cleanTags.join("・")}などを備えています。`;
}

/**
 * 優先順位（個別description -> メタdescription/og:description -> 自動定型文）で紹介文を決定する純粋関数。
 */
export function resolveSiteDescription(params: {
  description?: string | null;
  metaDescription?: string | null;
  municipality: string;
  tags: readonly string[];
}): string {
  const direct = params.description?.trim();
  if (direct) return direct;

  const meta = params.metaDescription?.trim();
  if (meta) return meta;

  return buildFallbackSiteDescription(params.municipality, params.tags);
}

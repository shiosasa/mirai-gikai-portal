import { getSupabaseClient } from "./supabase";
import { DB_SNAPSHOT } from "@/data/db-snapshot";
import { INITIAL_SITES } from "@/data/sites";
import { localPortalSites } from "./site-filters";
import { isNewListing } from "./new-listing";
import { getSiteFeatures, sortPortalSites } from "./sort-sites";
import {
  extractMetaDescription,
  resolveSiteDescription,
} from "./site-description";
import { MiraiGikaiSite } from "@/types/portal";

const META_FETCH_TIMEOUT_MS = 3000;

async function fetchMetaDescription(url: string): Promise<string | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), META_FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      method: "GET",
      redirect: "follow",
      signal: controller.signal,
      next: { revalidate: 86400 },
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; MiraiGikaiPortalBot/1.0)",
        Accept: "text/html",
      },
    });
    if (!res.ok) return null;
    const html = await res.text();
    return extractMetaDescription(html.slice(0, 65536));
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function withResolvedDescriptions(
  sites: MiraiGikaiSite[]
): Promise<MiraiGikaiSite[]> {
  return Promise.all(
    sites.map(async (site) => {
      const features = getSiteFeatures(site);
      const direct = site.description?.trim();
      if (direct) {
        return { ...site, description: direct };
      }

      const metaDescription = await fetchMetaDescription(site.url);
      return {
        ...site,
        description: resolveSiteDescription({
          description: site.description,
          metaDescription,
          municipality: site.municipality,
          tags: features,
        }),
      };
    })
  );
}

function withNewListings(
  sites: MiraiGikaiSite[],
  now = Date.now()
): MiraiGikaiSite[] {
  return sites.map((site) => ({
    ...site,
    isNew: isNewListing(site.createdAt, now),
  }));
}

function offlineSites(): MiraiGikaiSite[] {
  const source = DB_SNAPSHOT.length > 0 ? DB_SNAPSHOT : INITIAL_SITES;
  return sortPortalSites(withNewListings(localPortalSites(source)));
}

export async function getSites(): Promise<MiraiGikaiSite[]> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return offlineSites();
  }

  try {
    const { data, error } = await supabase
      .from("portal_sites")
      .select("*")
      .eq("is_active", true)
      .order("display_order", { ascending: true });

    if (error || !data || data.length === 0) {
      return offlineSites();
    }

    const mapped: MiraiGikaiSite[] = data.map((row: any) => ({
      id: row.id,
      prefecture: row.prefecture,
      municipality: row.municipality,
      siteName: row.site_name,
      url: row.url,
      githubUrl: row.github_url || undefined,
      authorName: row.author_name,
      authorSocialUrl: row.author_social_url || undefined,
      description: row.description || undefined,
      genres: row.genres ?? [],
      features: row.features ?? [],
      featured: row.featured ?? false,
      hasRuby: row.has_ruby ?? false,
      hasLevelSwitch: row.has_level_switch ?? false,
      hasAiAssistant: row.has_ai_assistant ?? false,
      hasAiInterview: row.has_ai_interview ?? false,
      hasOpenSource: row.has_open_source ?? false,
      governanceType: row.governance_type,
      region: row.region,
      isOfficial: row.is_official,
      createdAt: row.created_at,
    }));

    const resolved = await withResolvedDescriptions(localPortalSites(mapped));
    return sortPortalSites(withNewListings(resolved));
  } catch (err) {
    console.error("Failed to load sites from Supabase:", err);
    return offlineSites();
  }
}

export const TEMPLATE_FORK_SOURCES = [
  "team-mirai/mirai-gikai",
  "shiosasa/mirai-gikai-template",
] as const;

export type GitHubRepoItem = {
  full_name: string;
  name?: string;
  description?: string | null;
  homepage?: string | null;
  html_url?: string;
  forks_count?: number;
  archived?: boolean;
  disabled?: boolean;
  owner?: {
    login?: string;
  };
};

/**
 * フォーク元GitHubリポジトリURLの形式を検証する純粋関数。
 */
export function isValidGitHubRepoUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return false;
    }
    const host = parsed.hostname.toLowerCase();
    if (host !== "github.com" && host !== "www.github.com") {
      return false;
    }
    const segments = parsed.pathname.split("/").filter(Boolean);
    return segments.length >= 2;
  } catch {
    return false;
  }
}

/**
 * 起点リポジトリ配列から孫フォークを含めて再帰的にフォークを収集する純粋関数（fetch依存をDI）。
 */
export async function collectForkRepositories(
  seedRepos: readonly string[],
  fetchForksPage: (
    repoFullName: string,
    page: number
  ) => Promise<GitHubRepoItem[]>,
  maxDepth = 4
): Promise<GitHubRepoItem[]> {
  const discovered = new Map<string, GitHubRepoItem>();
  const visitedParents = new Set<string>();
  const queue: Array<{ fullName: string; depth: number }> = seedRepos.map(
    (fullName) => ({
      fullName,
      depth: 0,
    })
  );

  while (queue.length > 0) {
    const current = queue.shift();
    if (!current) continue;
    const key = current.fullName.toLowerCase();
    if (visitedParents.has(key) || current.depth >= maxDepth) {
      continue;
    }
    visitedParents.add(key);

    let page = 1;
    while (true) {
      const items = await fetchForksPage(current.fullName, page);
      if (!Array.isArray(items) || items.length === 0) {
        break;
      }
      for (const item of items) {
        if (!item?.full_name || item.archived || item.disabled) {
          continue;
        }
        const itemKey = item.full_name.toLowerCase();
        if (!discovered.has(itemKey)) {
          discovered.set(itemKey, item);
        }
        if ((item.forks_count ?? 0) > 0 && !visitedParents.has(itemKey)) {
          queue.push({ fullName: item.full_name, depth: current.depth + 1 });
        }
      }
      if (items.length < 100) {
        break;
      }
      page += 1;
    }
  }

  return Array.from(discovered.values());
}

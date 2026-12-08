export const BROKEN_THRESHOLD_DAYS = 5;
export const BROKEN_THRESHOLD_MS = BROKEN_THRESHOLD_DAYS * 24 * 60 * 60 * 1000;

export type LinkCheckEntry = {
  firstBrokenAt: string;
  lastCheckedAt: string;
  lastReason: string;
  notifiedAt: string | null;
};

export type LinkCheckStateMap = Record<string, LinkCheckEntry>;

export type PortalSiteRow = {
  id: string;
  prefecture: string;
  municipality: string;
  site_name: string;
  url: string;
  author_name: string;
  author_social_url: string | null;
  description: string;
  genres: string[];
  governance_type: string;
  region: string;
};

export type LinkCheckOutcome = {
  ok: boolean;
  reason: string;
};

export type ExpiredBrokenSite = {
  site: PortalSiteRow;
  entry: LinkCheckEntry;
};

export function normalizePortalUrl(url: string): string {
  const trimmed = url.trim();
  try {
    const parsed = new URL(trimmed);
    const pathname = parsed.pathname.replace(/\/+$/, "");
    return `${parsed.protocol}//${parsed.host.toLowerCase()}${pathname}${parsed.search}`;
  } catch {
    return trimmed.replace(/\/+$/, "").toLowerCase();
  }
}

/**
 * HTTPステータスコードが「サイト生存（リンク切れではない）」とみなせるかを判定する。
 * 401/403/405/429 はWAFやアクセス制限による応答が多いためリンク切れ扱いしない。
 */
export function isReachableHttpStatus(status: number): boolean {
  if (status >= 200 && status < 400) return true;
  return status === 401 || status === 403 || status === 405 || status === 429;
}

/**
 * 前回のリンク状態と今回のチェック結果から、次回の状態と「5日間経過で新規通知対象」を算出する純粋関数。
 */
export function evaluateLinkCheckState(params: {
  sites: readonly PortalSiteRow[];
  checkResults: ReadonlyMap<string, LinkCheckOutcome>;
  prevState: Readonly<LinkCheckStateMap>;
  nowIso: string;
  thresholdMs?: number;
}): {
  nextState: LinkCheckStateMap;
  newlyExpired: ExpiredBrokenSite[];
} {
  const {
    sites,
    checkResults,
    prevState,
    nowIso,
    thresholdMs = BROKEN_THRESHOLD_MS,
  } = params;
  const nowMs = Date.parse(nowIso);
  const nextState: LinkCheckStateMap = {};
  const newlyExpired: ExpiredBrokenSite[] = [];

  for (const site of sites) {
    const outcome = checkResults.get(site.id);
    if (!outcome) {
      if (prevState[site.id]) {
        nextState[site.id] = { ...prevState[site.id] };
      }
      continue;
    }

    if (outcome.ok) {
      // 復旧した場合はエラー履歴をリセット
      continue;
    }

    const prev = prevState[site.id];
    const entry: LinkCheckEntry = prev
      ? {
          firstBrokenAt: prev.firstBrokenAt,
          lastCheckedAt: nowIso,
          lastReason: outcome.reason,
          notifiedAt: prev.notifiedAt ?? null,
        }
      : {
          firstBrokenAt: nowIso,
          lastCheckedAt: nowIso,
          lastReason: outcome.reason,
          notifiedAt: null,
        };

    const firstBrokenMs = Date.parse(entry.firstBrokenAt);
    const elapsedMs =
      Number.isFinite(nowMs) && Number.isFinite(firstBrokenMs)
        ? nowMs - firstBrokenMs
        : 0;

    if (elapsedMs >= thresholdMs && !entry.notifiedAt) {
      newlyExpired.push({ site, entry });
    }

    nextState[site.id] = entry;
  }

  return { nextState, newlyExpired };
}

/**
 * portal_submissions に登録するリンク切れ報告レコードを生成する純粋関数。
 */
export function buildBrokenSubmission(
  site: PortalSiteRow,
  entry: LinkCheckEntry
) {
  const firstBrokenDate = entry.firstBrokenAt.slice(0, 10);
  return {
    report_type: "broken",
    prefecture: site.prefecture,
    municipality: site.municipality,
    site_name: site.site_name,
    url: site.url,
    author_name: site.author_name,
    author_social_url: site.author_social_url,
    description: site.description,
    genres: site.genres,
    governance_type: site.governance_type,
    region: site.region,
    reporter_name: "自動リンクチェック",
    broken_detail: `${BROKEN_THRESHOLD_DAYS}日間連続でリンク切れを検知しました（初回検知: ${firstBrokenDate} / 最終結果: ${entry.lastReason}）`,
    status: "pending",
  };
}

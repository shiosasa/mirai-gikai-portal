/**
 * 地方版みらい議会ポータル リンク切れ監視スクリプト
 *
 * portal_sites (is_active = true) の全URLを巡回し、
 * 5日間連続でアクセス不能（404 / 5xx / 接続エラー等）が続いたサイトを
 * portal_submissions に report_type: "broken", status: "pending" として自動登録し、
 * NOTIFICATION_WEBHOOK_URL へ通知します。
 */

import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import {
  buildBrokenSubmission,
  evaluateLinkCheckState,
  isReachableHttpStatus,
  normalizePortalUrl,
} from "../src/lib/broken-links.ts";

const isDryRun = process.argv.includes("--dry-run");
const STATE_FILE_PATH = path.resolve(
  process.cwd(),
  "data/link-check-state.json"
);
const REQUEST_TIMEOUT_MS = 15000;
const CONCURRENCY = 5;

const supabaseUrl =
  process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
const supabaseKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_KEY;
const webhookUrl = process.env.NOTIFICATION_WEBHOOK_URL;

function loadState() {
  try {
    if (!fs.existsSync(STATE_FILE_PATH)) return {};
    const raw = fs.readFileSync(STATE_FILE_PATH, "utf8");
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch (err) {
    console.warn("状態ファイルの読み込みに失敗したため空で初期化します:", err);
    return {};
  }
}

function saveState(state) {
  fs.mkdirSync(path.dirname(STATE_FILE_PATH), { recursive: true });
  fs.writeFileSync(STATE_FILE_PATH, `${JSON.stringify(state, null, 2)}\n`);
}

async function fetchOnce(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      method: "GET",
      redirect: "follow",
      signal: controller.signal,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (compatible; MiraiGikaiPortalLinkChecker/1.0)",
        Accept: "text/html,application/xhtml+xml,*/*;q=0.8",
      },
    });
    if (isReachableHttpStatus(res.status)) {
      return { ok: true, reason: `HTTP ${res.status}` };
    }
    return { ok: false, reason: `HTTP ${res.status}` };
  } catch (err) {
    if (err && err.name === "AbortError") {
      return { ok: false, reason: `タイムアウト (${REQUEST_TIMEOUT_MS}ms)` };
    }
    const message = err instanceof Error ? err.message : String(err);
    return { ok: false, reason: `接続エラー (${message})` };
  } finally {
    clearTimeout(timer);
  }
}

async function checkSiteUrl(url) {
  const first = await fetchOnce(url);
  if (first.ok) return first;

  // 一時的なネットワーク揺らぎを除外するため2秒待って1回だけリトライ
  await new Promise((resolve) => setTimeout(resolve, 2000));
  return fetchOnce(url);
}

async function runWithConcurrency(items, worker, concurrency) {
  const results = new Map();
  let index = 0;

  async function next() {
    while (index < items.length) {
      const current = items[index];
      index += 1;
      const outcome = await worker(current);
      results.set(current.id, outcome);
    }
  }

  await Promise.all(
    Array.from({ length: Math.min(concurrency, items.length) }, () => next())
  );
  return results;
}

async function main() {
  if (!supabaseUrl || !supabaseKey) {
    console.error(
      "エラー: NEXT_PUBLIC_SUPABASE_URL と SUPABASE_SERVICE_ROLE_KEY が必要です。"
    );
    process.exit(1);
  }

  const supabase = createClient(supabaseUrl, supabaseKey);
  const nowIso = new Date().toISOString();

  console.log(
    `=== 地方版みらい議会 リンク切れ監視開始 (${isDryRun ? "DRY-RUN" : "本番"} / ${nowIso}) ===`
  );

  const { data: sites, error: sitesErr } = await supabase
    .from("portal_sites")
    .select(
      "id, prefecture, municipality, site_name, url, author_name, author_social_url, description, genres, governance_type, region"
    )
    .eq("is_active", true);

  if (sitesErr) {
    console.error("portal_sites の取得に失敗しました:", sitesErr);
    process.exit(1);
  }

  console.log(`チェック対象サイト: ${sites.length} 件`);
  const checkResults = await runWithConcurrency(
    sites,
    async (site) => {
      const outcome = await checkSiteUrl(site.url);
      if (!outcome.ok) {
        console.warn(`⚠️ [NG] ${site.site_name} (${site.url}): ${outcome.reason}`);
      }
      return outcome;
    },
    CONCURRENCY
  );

  const prevState = loadState();
  const { nextState, newlyExpired } = evaluateLinkCheckState({
    sites,
    checkResults,
    prevState,
    nowIso,
  });

  const brokenCount = Object.keys(nextState).length;
  console.log(`現在のエラー継続中: ${brokenCount} 件`);
  console.log(`5日間経過で新規通知対象: ${newlyExpired.length} 件`);

  // 既存の未対応（pending）リンク切れ報告との重複を除外
  const pendingBrokenUrls = new Set();
  const { data: pendingSubs, error: subsErr } = await supabase
    .from("portal_submissions")
    .select("url")
    .eq("report_type", "broken")
    .eq("status", "pending");

  if (subsErr) {
    console.warn("portal_submissions の重複確認警告:", subsErr.message);
  } else if (pendingSubs) {
    for (const row of pendingSubs) {
      if (row.url) pendingBrokenUrls.add(normalizePortalUrl(row.url));
    }
  }

  const toInsert = [];
  const notifiedSites = [];

  for (const item of newlyExpired) {
    const normalized = normalizePortalUrl(item.site.url);
    if (pendingBrokenUrls.has(normalized)) {
      console.log(
        `スキップ（既に未対応のリンク切れ報告あり）: ${item.site.site_name}`
      );
      nextState[item.site.id].notifiedAt = nowIso;
      continue;
    }

    toInsert.push(buildBrokenSubmission(item.site, item.entry));
    notifiedSites.push(item);
    nextState[item.site.id].notifiedAt = nowIso;
  }

  if (!isDryRun) {
    if (toInsert.length > 0) {
      const { error: insertErr } = await supabase
        .from("portal_submissions")
        .insert(toInsert);
      if (insertErr) {
        console.error("portal_submissions への登録に失敗しました:", insertErr);
        process.exit(1);
      }
      console.log(
        `✅ portal_submissions に ${toInsert.length} 件のリンク切れ報告を登録しました。`
      );
    }

    saveState(nextState);
    console.log(`状態ファイルを更新しました: ${STATE_FILE_PATH}`);
  } else {
    console.log("DRY-RUN のため DB 登録と状態ファイル保存はスキップします。");
    for (const s of toInsert) {
      console.log(`- [登録予定] ${s.site_name} (${s.url}): ${s.broken_detail}`);
    }
  }

  if (!isDryRun && webhookUrl && notifiedSites.length > 0) {
    const lines = notifiedSites
      .slice(0, 10)
      .map(
        ({ site, entry }) =>
          `• **${site.site_name}** (${site.prefecture} ${site.municipality})\n  URL: ${site.url}\n  状態: ${entry.lastReason}（初回検知: ${entry.firstBrokenAt.slice(0, 10)}）`
      )
      .join("\n\n");

    const message = {
      content: `🚨 **【リンク切れ検知】5日間連続でアクセスできない地方版サイトが ${notifiedSites.length} 件見つかりました**\n\n管理画面の「未確認の申請・報告リスト（broken）」へ自動登録しました。内容を確認し、URL修正または非公開化をご対応ください。\n\n${lines}${
        notifiedSites.length > 10
          ? `\n\n...他 ${notifiedSites.length - 10} 件`
          : ""
      }`,
    };

    try {
      const res = await fetch(webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(message),
      });
      if (res.ok) {
        console.log("✅ Webhook 通知を送信しました。");
      } else {
        console.warn(`Webhook 送信警告 (${res.status}):`, await res.text());
      }
    } catch (err) {
      console.error("Webhook 通知エラー:", err);
    }
  }

  if (process.env.GITHUB_STEP_SUMMARY) {
    const summaryRows =
      notifiedSites.length > 0
        ? notifiedSites
            .map(
              ({ site, entry }) =>
                `| **${site.site_name}** | ${site.prefecture} ${site.municipality} | ${site.url} | ${entry.firstBrokenAt.slice(0, 10)} | ${entry.lastReason} |`
            )
            .join("\n")
        : "";
    const summary =
      notifiedSites.length > 0
        ? `### 🚨 リンク切れ監視結果（5日間経過）\n\n**${notifiedSites.length} 件を管理画面（portal_submissions）に自動登録しました。**\n\n| サイト名 | 自治体 | URL | 初回検知日 | 最終エラー |\n|---|---|---|---|---|\n${summaryRows}\n`
        : `### ✅ リンク切れ監視結果\n\nチェック対象 ${sites.length} 件中、5日間経過した新規リンク切れはありませんでした（現在のエラー継続中: ${brokenCount} 件）。\n`;
    fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${summary}\n`);
  }
}

main().catch((err) => {
  console.error("予期せぬエラー:", err);
  process.exit(1);
});

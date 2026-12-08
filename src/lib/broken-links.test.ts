import assert from "node:assert/strict";
import test from "node:test";
import {
  BROKEN_THRESHOLD_MS,
  type PortalSiteRow,
  buildBrokenSubmission,
  evaluateLinkCheckState,
  isReachableHttpStatus,
  normalizePortalUrl,
} from "./broken-links.ts";

const sampleSite: PortalSiteRow = {
  id: "oita-city",
  prefecture: "大分県",
  municipality: "大分市",
  site_name: "みらいぎかいっち＠大分市",
  url: "https://mirai-gikai-oitacity-web.vercel.app/",
  author_name: "しおぱん",
  author_social_url: "https://x.com/shiopan_222",
  description: "大分市議会の市民情報サイト",
  genres: ["Webアプリ"],
  governance_type: "市区",
  region: "九州・沖縄",
};

test("isReachableHttpStatus: 2xx/3xxとWAF系401/403/405/429は到達可能、404/500はリンク切れ", () => {
  assert.equal(isReachableHttpStatus(200), true);
  assert.equal(isReachableHttpStatus(301), true);
  assert.equal(isReachableHttpStatus(403), true);
  assert.equal(isReachableHttpStatus(429), true);
  assert.equal(isReachableHttpStatus(404), false);
  assert.equal(isReachableHttpStatus(410), false);
  assert.equal(isReachableHttpStatus(500), false);
});

test("normalizePortalUrl: 末尾スラッシュやホストの大文字小文字を正規化する", () => {
  assert.equal(
    normalizePortalUrl("https://Example.COM/foo/"),
    "https://example.com/foo"
  );
});

test("evaluateLinkCheckState: 初回エラーは記録のみ、5日経過でnewlyExpiredに入る", () => {
  const day0 = "2026-12-01T00:00:00.000Z";
  const day4 = "2026-12-05T23:59:59.000Z";
  const day5 = new Date(Date.parse(day0) + BROKEN_THRESHOLD_MS).toISOString();

  const results = new Map([
    [sampleSite.id, { ok: false, reason: "HTTP 404" }],
  ]);

  const step0 = evaluateLinkCheckState({
    sites: [sampleSite],
    checkResults: results,
    prevState: {},
    nowIso: day0,
  });
  assert.equal(step0.newlyExpired.length, 0);
  assert.equal(step0.nextState[sampleSite.id]?.firstBrokenAt, day0);

  const step4 = evaluateLinkCheckState({
    sites: [sampleSite],
    checkResults: results,
    prevState: step0.nextState,
    nowIso: day4,
  });
  assert.equal(step4.newlyExpired.length, 0);

  const step5 = evaluateLinkCheckState({
    sites: [sampleSite],
    checkResults: results,
    prevState: step4.nextState,
    nowIso: day5,
  });
  assert.equal(step5.newlyExpired.length, 1);
  assert.equal(step5.newlyExpired[0]?.site.id, sampleSite.id);
});

test("evaluateLinkCheckState: 途中で復旧した場合は履歴がリセットされる", () => {
  const day0 = "2026-12-01T00:00:00.000Z";
  const day2 = "2026-12-03T00:00:00.000Z";
  const resRecovered = evaluateLinkCheckState({
    sites: [sampleSite],
    checkResults: new Map([[sampleSite.id, { ok: true, reason: "HTTP 200" }]]),
    prevState: {
      [sampleSite.id]: {
        firstBrokenAt: day0,
        lastCheckedAt: day0,
        lastReason: "HTTP 404",
        notifiedAt: null,
      },
    },
    nowIso: day2,
  });
  assert.equal(resRecovered.newlyExpired.length, 0);
  assert.equal(resRecovered.nextState[sampleSite.id], undefined);
});

test("evaluateLinkCheckState: すでにnotifiedAtが入っている場合は再通知しない", () => {
  const day0 = "2026-12-01T00:00:00.000Z";
  const day6 = "2026-12-07T00:00:00.000Z";
  const res = evaluateLinkCheckState({
    sites: [sampleSite],
    checkResults: new Map([[sampleSite.id, { ok: false, reason: "HTTP 404" }]]),
    prevState: {
      [sampleSite.id]: {
        firstBrokenAt: day0,
        lastCheckedAt: "2026-12-06T00:00:00.000Z",
        lastReason: "HTTP 404",
        notifiedAt: "2026-12-06T00:00:00.000Z",
      },
    },
    nowIso: day6,
  });
  assert.equal(res.newlyExpired.length, 0);
});

test("buildBrokenSubmission: report_type=broken, status=pending の登録データを生成する", () => {
  const submission = buildBrokenSubmission(sampleSite, {
    firstBrokenAt: "2026-12-01T00:00:00.000Z",
    lastCheckedAt: "2026-12-06T00:00:00.000Z",
    lastReason: "HTTP 404",
    notifiedAt: null,
  });
  assert.equal(submission.report_type, "broken");
  assert.equal(submission.status, "pending");
  assert.equal(submission.reporter_name, "自動リンクチェック");
  assert.match(submission.broken_detail, /5日間連続/);
  assert.match(submission.broken_detail, /2026-12-01/);
  assert.match(submission.broken_detail, /HTTP 404/);
});

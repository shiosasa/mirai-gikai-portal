import assert from "node:assert/strict";
import test from "node:test";
import {
  collectForkRepositories,
  extractGitHubRepoFullName,
  isValidGitHubRepoUrl,
} from "./fork-detection.ts";

test("extractGitHubRepoFullName: owner/repoを正しく抽出する", () => {
  assert.equal(
    extractGitHubRepoFullName("https://github.com/bakumon1107/mirai-gikai-fukuoka-pref/"),
    "bakumon1107/mirai-gikai-fukuoka-pref"
  );
  assert.equal(
    extractGitHubRepoFullName("https://github.com/shiosasa/mirai-gikai-template.git"),
    "shiosasa/mirai-gikai-template"
  );
  assert.equal(extractGitHubRepoFullName("https://github.com/shiosasa"), null);
});

test("isValidGitHubRepoUrl: GitHubリポジトリURLのみtrueを返す", () => {
  assert.equal(
    isValidGitHubRepoUrl("https://github.com/shiosasa/mirai-gikai-oitacity"),
    true
  );
  assert.equal(isValidGitHubRepoUrl("https://github.com/shiosasa"), false);
  assert.equal(isValidGitHubRepoUrl("https://example.com/a/b"), false);
  assert.equal(isValidGitHubRepoUrl("not-a-url"), false);
});

test("collectForkRepositories: 本家・テンプレート・孫フォークを重複なく収集する", async () => {
  const mockGraph = {
    "team-mirai/mirai-gikai": [
      { full_name: "userA/mirai-gikai-a", forks_count: 1 },
      { full_name: "userB/mirai-gikai-archived", forks_count: 2, archived: true },
    ],
    "userA/mirai-gikai-a": [
      { full_name: "userC/grandchild-fork", forks_count: 0 },
    ],
    "shiosasa/mirai-gikai-template": [
      { full_name: "userD/template-fork", forks_count: 0 },
      { full_name: "userA/mirai-gikai-a", forks_count: 1 },
    ],
  };

  const results = await collectForkRepositories(
    ["team-mirai/mirai-gikai", "shiosasa/mirai-gikai-template"],
    async (repo, page) => (page === 1 ? (mockGraph[repo] ?? []) : [])
  );

  assert.deepEqual(
    results.map((r) => r.full_name).sort(),
    ["userA/mirai-gikai-a", "userC/grandchild-fork", "userD/template-fork"]
  );
});

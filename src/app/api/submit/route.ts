import { NextRequest, NextResponse } from "next/server";
import { isValidGitHubRepoUrl } from "@/lib/fork-detection";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    const {
      reportType = "new",
      prefecture,
      municipality,
      siteName,
      url,
      githubUrl,
      authorName,
      authorSocialUrl,
      features,
      governanceType,
      region,
      reporterName,
      reporterContact,
      brokenDetail,
    } = body;

    if (reportType === "broken") {
      if (!siteName || !brokenDetail) {
        return NextResponse.json(
          { error: "対象のサイト名と状況の詳細を入力してください" },
          { status: 400 }
        );
      }
    } else {
      if (!prefecture || !siteName || !url || !githubUrl) {
        return NextResponse.json(
          {
            error:
              "必須項目（サイト名・サイトURL・対象自治体・GitHubリポジトリURL）が入力されていません",
          },
          { status: 400 }
        );
      }

      try {
        new URL(url);
      } catch {
        return NextResponse.json(
          { error: "有効なサイトURLを入力してください" },
          { status: 400 }
        );
      }

      if (!isValidGitHubRepoUrl(githubUrl)) {
        return NextResponse.json(
          {
            error:
              "有効なフォーク元のGitHubリポジトリURL（例: https://github.com/owner/repo）を入力してください",
          },
          { status: 400 }
        );
      }
    }

    const featureList: string[] = Array.isArray(features) ? features : [];
    const submissionGenres = Array.from(
      new Set(["Webアプリ", ...featureList])
    );

    const { getSupabaseClient } = await import("@/lib/supabase");
    const supabase = getSupabaseClient();
    if (supabase) {
      const insertPayload = {
        report_type: reportType,
        prefecture: prefecture || null,
        municipality: municipality || prefecture || null,
        governance_type: governanceType || "市区",
        region: region || "関東",
        site_name: siteName,
        url: url || null,
        github_url: githubUrl ? String(githubUrl).trim() : null,
        author_name: authorName || "開発者・運営者本人",
        author_social_url: authorSocialUrl || null,
        description: null,
        genres: submissionGenres,
        reporter_name: reporterName || "自薦",
        reporter_contact: reporterContact || (githubUrl ? String(githubUrl).trim() : null),
        broken_detail: brokenDetail || null,
        status: "pending",
      };

      const { error: dbError } = await supabase
        .from("portal_submissions")
        .insert(insertPayload);

      if (dbError) {
        console.error("Supabase insert error:", dbError);
        return NextResponse.json(
          { error: "データベースへの保存に失敗しました" },
          { status: 500 }
        );
      }
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Submit API Error:", error);
    return NextResponse.json(
      { error: "リクエストの処理に失敗しました" },
      { status: 500 }
    );
  }
}

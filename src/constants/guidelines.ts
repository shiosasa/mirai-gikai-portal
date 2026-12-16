import { FEATURE_TAGS, FeatureTag } from "@/types/portal";

export const CONTACT_INFO = {
  label: "となりの政治（しおぱん）",
  url: "https://sites.google.com/view/tonarinoseiji/",
} as const;

/**
 * 地方版みらい議会の掲載基準ガイドライン
 */
export const LISTING_GUIDELINES = {
  title: "地方版みらい議会 掲載基準",
  description:
    "全国「地方版みらい議会」リンク集では、以下の2つの基準を満たすインディペンデントな地方版プロジェクトを掲載対象としています。",

  /** 必須条件（すべて満たすことが必須） */
  mustConditions: [
    {
      id: "forked",
      number: 1,
      title: "本家・派生テンプレートをフォークしたプロジェクトであること",
      text: "本家「みらい議会」のGitHubリポジトリ（または本家をベースに地方版向けにカスタマイズされた派生テンプレートリポジトリ）をフォークして開発・運営されていること。",
    },
    {
      id: "independent",
      number: 2,
      title: "シビックテック・地域有志による独立したプロジェクトであること",
      text: "自治体や議会事務局の公式広報ではなく、シビックテックや地域有志等によるインディペンデント（自主的）なプロジェクトであること。",
    },
  ],

  /** 機能タグ（任意・該当するもの） */
  optionalConditions: {
    title: "対応機能タグ（任意）",
    items: [
      {
        id: "features",
        category: "実装されている主な機能",
        text: "「ルビ機能」「簡単・難しいの切り替え」「AIアシスタント」「AIインタビュー」「オープンソース」などの特徴をタグとして表示しています。",
        relatedTags: FEATURE_TAGS as readonly FeatureTag[],
      },
    ],
    tags: FEATURE_TAGS,
  },

  /** 自動収集・検出の仕組み */
  discoveryMethod: {
    title: "掲載サイトの収集方法・基準",
    points: [
      "本家「みらい議会」（team-mirai/mirai-gikai）、派生テンプレート（shiosasa/mirai-gikai-template）、および登録済みの地方版リポジトリを起点に、GitHub API でフォーク・孫フォーク（波及して派生したリポジトリ）を再帰的に自動検出しています。",
      "検出されたリポジトリのうち、公開URLが確認でき、上記の掲載基準を満たすものを運営確認のうえ順次掲載しています。",
      "テンプレート利用（Use this template）やクローン再プッシュ等で GitHub 上のフォーク紐付けがない場合や、リポジトリに公開URLが未設定の場合は自動検出されないため、掲載申請フォーム（自薦）よりフォーク元 GitHub リポジトリ URL を添えてご申請ください。",
    ],
  },
} as const;

export type MustCondition =
  (typeof LISTING_GUIDELINES.mustConditions)[number];
export type OptionalConditionItem =
  (typeof LISTING_GUIDELINES.optionalConditions.items)[number];

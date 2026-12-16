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
} as const;

export type MustCondition =
  (typeof LISTING_GUIDELINES.mustConditions)[number];
export type OptionalConditionItem =
  (typeof LISTING_GUIDELINES.optionalConditions.items)[number];

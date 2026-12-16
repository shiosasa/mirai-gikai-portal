import assert from "node:assert/strict";
import test from "node:test";
import {
  buildFallbackSiteDescription,
  extractMetaDescription,
  resolveSiteDescription,
} from "./site-description.ts";

test("extractMetaDescription: name=description を最優先し、なければ og:description を返す", () => {
  const htmlBoth = `
    <html><head>
      <meta property="og:description" content="OG説明文" />
      <meta name="description" content="標準メタ説明文 &amp; 詳細" />
    </head></html>
  `;
  assert.equal(extractMetaDescription(htmlBoth), "標準メタ説明文 & 詳細");

  const htmlOgOnly = `
    <html><head>
      <meta content="属性順が逆のOG説明" property="og:description" />
    </head></html>
  `;
  assert.equal(extractMetaDescription(htmlOgOnly), "属性順が逆のOG説明");
  assert.equal(extractMetaDescription("<html><head></head></html>"), null);
});

test("buildFallbackSiteDescription: タグ有無に応じた定型文を生成する", () => {
  assert.equal(
    buildFallbackSiteDescription("大分市", ["ルビ機能", "AIアシスタント"]),
    "大分市の議会情報や議案をわかりやすく可視化する地域版みらい議会です。ルビ機能・AIアシスタントなどを備えています。"
  );
  assert.equal(
    buildFallbackSiteDescription("大分市", []),
    "大分市の議会情報や議案をわかりやすく可視化する地域版みらい議会です。"
  );
});

test("resolveSiteDescription: 個別 > OGP/meta > 定型文の優先順位で決定する", () => {
  assert.equal(
    resolveSiteDescription({
      description: "個別の紹介文",
      metaDescription: "メタ説明文",
      municipality: "大分市",
      tags: ["ルビ機能"],
    }),
    "個別の紹介文"
  );
  assert.equal(
    resolveSiteDescription({
      description: "  ",
      metaDescription: "メタ説明文",
      municipality: "大分市",
      tags: ["ルビ機能"],
    }),
    "メタ説明文"
  );
  assert.equal(
    resolveSiteDescription({
      description: "",
      metaDescription: null,
      municipality: "大分市",
      tags: ["ルビ機能"],
    }),
    "大分市の議会情報や議案をわかりやすく可視化する地域版みらい議会です。ルビ機能などを備えています。"
  );
});

# mm-markdownjs

Markdown を解析して HTML を出力する TypeScript ライブラリ。
目次（TOC）の生成に対応し、生成する各タグのクラス名にプレフィックス（既定: `mm-mkdn-`）を付与する。

## インストール

```bash
npm install mm-markdownjs
```

## 使い方

```ts
import markdownToHtml, { render } from 'mm-markdownjs';

// マークダウン文字列を HTML に変換する
markdownToHtml('# Hello\n\nworld');
// => '<h1 class="mm-mkdn-h1" id="hello">Hello</h1>\n<p class="mm-mkdn-p">world</p>'

// 目次を先頭に付与する
markdownToHtml('# Hello', { toc: true });

// 本文・見出し一覧・目次 HTML をまとめて取得する
const { html, toc, tocHtml } = render('# Hello\n\n## World');
```

## オプション

| 名前          | 型        | 既定値        | 説明                                             |
| ------------- | --------- | ------------- | ------------------------------------------------ |
| `classPrefix` | `string`  | `'mm-mkdn-'`  | 生成する各タグのクラス名に付与するプレフィックス |
| `toc`         | `boolean` | `false`       | `true` で本文の先頭に目次 HTML を付与する        |

## 対応している記法

- 見出し（`#`〜`######`）— `id` 付きでアンカー化
- 段落・改行
- 強調（`**bold**` / `*italic*`）
- インラインコード / フェンス付きコードブロック
- リンク・画像
- 順序付き／順序なしリスト
- 引用・水平線

生成されるタグには `mm-mkdn-h1`、`mm-mkdn-p` のようにプレフィックス付きのクラスが付与される。

## 開発

```bash
npm run lint       # ESLint
npm test           # Vitest
npm run typecheck  # 型チェック
npm run build      # dist/ へビルド
```

## ライセンス

MIT

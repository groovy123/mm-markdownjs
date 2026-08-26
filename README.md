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

// 生の HTML タグをそのまま出力する（既定はエスケープ。詳細は「allowHtml オプション」参照）
markdownToHtml('<div class="custom">raw</div>\n\n**bold**', { allowHtml: true });
```

## オプション

| 名前          | 型        | 既定値        | 説明                                                             |
| ------------- | --------- | ------------- | ------------------------------------------------------------------ |
| `classPrefix` | `string`  | `'mm-mkdn-'`  | 生成する各タグのクラス名に付与するプレフィックス                   |
| `toc`         | `boolean` | `false`       | `true` で本文の先頭に目次 HTML を付与する                          |
| `allowHtml`   | `boolean` | `false`       | `true` でコードブロック外の生 HTML タグをエスケープせず出力する    |

## 対応している記法

- 見出し（`#`〜`######`）— `id` 付きでアンカー化
- 段落・改行
- 強調（`**bold**` / `*italic*`）、取り消し線（`~~text~~`）
- インラインコード / フェンス付きコードブロック
- リンク・画像
- 順序付き／順序なしリスト（ネスト対応。階層ごとに `mm-mkdn-ul-1`、`mm-mkdn-ul-2`… のようにクラス名末尾へ階層番号を付与）
- テーブル（`| ... | ... |` 形式。`:---`/`:---:`/`---:` によるセル揃えにも対応し、`mm-mkdn-text-left` 等のクラスを付与）
- 引用・水平線
- GitHub Alerts（`> [!NOTE]` / `[!TIP]` / `[!IMPORTANT]` / `[!WARNING]` / `[!CAUTION]`）— 種別ごとのクラス（`mm-mkdn-note` など）を持つ `<div>` に変換
- Mermaid 図（```` ```mermaid ```` フェンスコードブロック）— `class="mermaid"` を持つ `<pre>` に変換（詳細は「Mermaid 図」参照）

生成されるタグには `mm-mkdn-h1`、`mm-mkdn-p` のようにプレフィックス付きのクラスが付与される。

## 生成されるクラス一覧

以下は `classPrefix` の既定値 `mm-mkdn-` を付けた場合のクラス名。`classPrefix` を変更すると、すべてのクラス名の先頭がその値に置き換わる（例: `classPrefix: 'x-'` なら `mm-mkdn-h1` → `x-h1`）。

| クラス名                                                                                  | 適用要素            | 説明                                                             |
| ------------------------------------------------------------------------------------------ | ------------------- | ------------------------------------------------------------------ |
| `mm-mkdn-h1` 〜 `mm-mkdn-h6`                                                                | `<h1>`〜`<h6>`       | 見出し（`id` 属性でアンカー化）                                   |
| `mm-mkdn-p`                                                                                 | `<p>`                | 段落                                                                |
| `mm-mkdn-strong`                                                                            | `<strong>`           | 強調（`**bold**` / `__bold__`）                                    |
| `mm-mkdn-em`                                                                                | `<em>`               | 斜体（`*italic*` / `_italic_`）                                    |
| `mm-mkdn-del`                                                                               | `<del>`              | 取り消し線（`~~text~~`）                                           |
| `mm-mkdn-a`                                                                                 | `<a>`                | リンク                                                              |
| `mm-mkdn-img`                                                                               | `<img>`              | 画像                                                                |
| `mm-mkdn-code-inline`                                                                       | `<code>`             | インラインコード（`` `code` ``）                                   |
| `mm-mkdn-pre`                                                                               | `<pre>`              | フェンス付きコードブロックの外側                                   |
| `mm-mkdn-code`                                                                              | `<code>`             | フェンス付きコードブロックの中身                                   |
| `mm-mkdn-lang-{lang}`                                                                       | `<code>`             | コードブロックの言語（例: ```` ```ts ```` なら `mm-mkdn-lang-ts`。言語未指定時は付与されない） |
| `mm-mkdn-mermaid` / `mermaid`                                                               | `<pre>`              | Mermaid 図（```` ```mermaid ```` コードブロック）。`mermaid` クラスは Mermaid.js の既定セレクタ用 |
| `mm-mkdn-ul-{n}`                                                                            | `<ul>`               | 順序なしリスト。`n` はネストの階層番号（1 始まり）                 |
| `mm-mkdn-ol-{n}`                                                                            | `<ol>`               | 順序付きリスト。`n` はネストの階層番号（1 始まり）                 |
| `mm-mkdn-li`                                                                                | `<li>`               | リスト項目                                                          |
| `mm-mkdn-table`                                                                             | `<table>`            | テーブル全体                                                        |
| `mm-mkdn-tr`                                                                                | `<tr>`               | テーブルの行（ヘッダー・本文共通）                                 |
| `mm-mkdn-th`                                                                                | `<th>`               | テーブルのヘッダーセル                                             |
| `mm-mkdn-td`                                                                                | `<td>`               | テーブルの本文セル                                                 |
| `mm-mkdn-text-left` / `mm-mkdn-text-center` / `mm-mkdn-text-right`                          | `<th>` / `<td>`      | `:---` / `:---:` / `---:` によるセル揃え指定がある場合のみ付与     |
| `mm-mkdn-blockquote`                                                                        | `<blockquote>`       | 引用（Alerts マーカーが無い通常の引用）                            |
| `mm-mkdn-note` / `mm-mkdn-tip` / `mm-mkdn-important` / `mm-mkdn-warning` / `mm-mkdn-caution` | `<div>`              | GitHub Alerts（`> [!NOTE]` 等）の種別ごとのコンテナ                |
| `mm-mkdn-alert-title`                                                                       | `<p>`                | Alerts のタイトル行（`Note` / `Tip` など）                         |
| `mm-mkdn-hr`                                                                                | `<hr>`               | 水平線                                                              |
| `mm-mkdn-toc`                                                                               | `<nav>`              | 目次（TOC）全体（`toc: true` または `render()` 利用時）            |
| `mm-mkdn-toc-list`                                                                          | `<ul>`               | 目次の一覧                                                          |
| `mm-mkdn-toc-item`                                                                          | `<li>`               | 目次の各項目                                                        |
| `mm-mkdn-toc-level-{n}`                                                                     | `<li>`               | 対応する見出しレベル（`n` は 1〜6）                                |
| `mm-mkdn-toc-link`                                                                          | `<a>`                | 目次内のリンク                                                      |

### Mermaid 図

```` ```mermaid ```` フェンスコードブロックは、Mermaid.js が既定のセレクタ（`.mermaid`）で検出できるよう `<pre class="mm-mkdn-mermaid mermaid">` に変換される（中身は他のコードブロックと同様に常に HTML エスケープされる）。

```ts
markdownToHtml('```mermaid\nflowchart LR\n  A --> B\n```');
// => '<pre class="mm-mkdn-mermaid mermaid">flowchart LR\n  A --&gt; B</pre>'
```

このライブラリ自体は Mermaid 図を SVG として描画しない（依存関係ゼロの方針のため）。実際に図として表示するには、出力した HTML を読み込むページ側で [Mermaid.js](https://mermaid.js.org/) を読み込んで実行する必要がある。

```html
<script type="module">
  import mermaid from 'https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.esm.min.mjs';
  mermaid.initialize({ startOnLoad: true });
  // markdownToHtml() の出力を DOM に挿入した後に呼び出す
  mermaid.run();
</script>
```

> [!NOTE]
> `mermaid.initialize({ startOnLoad: true })` はページ読み込み時に自動で `.mermaid` 要素を探して描画する。動的に HTML を挿入した場合は挿入後に `mermaid.run()` を明示的に呼び出すこと。

### allowHtml オプション

既定ではセキュリティのため、マークダウン中の `<`、`>`、`&` などはすべて HTML エスケープされる（フェンス付きコードブロック・インラインコードスパンの中身は `allowHtml` の値に関わらず常にエスケープされる）。

`allowHtml: true` を指定すると、コードブロック外にある生の HTML タグはエスケープされずそのまま出力される。

```ts
markdownToHtml('<div class="custom">raw html</div>\n\n**bold**', { allowHtml: true });
// => '<div class="custom">raw html</div>\n<p class="mm-mkdn-p"><strong class="mm-mkdn-strong">bold</strong></p>'

markdownToHtml('text <b>bold</b> more', { allowHtml: true });
// => '<p class="mm-mkdn-p">text <b>bold</b> more</p>'
```

> [!WARNING]
> `allowHtml: true` はユーザー投稿など信頼できない入力を渡す場合、XSS（スクリプト注入）のリスクがある。信頼できるコンテンツにのみ使用すること。

## 開発

```bash
npm run lint       # ESLint
npm test           # Vitest
npm run typecheck  # 型チェック
npm run build      # dist/ へビルド
```

## ライセンス

MIT

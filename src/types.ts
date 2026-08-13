/** マークダウン変換のオプション。 */
export interface MarkdownOptions {
  /**
   * 生成される各タグのクラス名に付与するプレフィックス。
   * 例: `mm-mkdn-` を指定すると見出しは `mm-mkdn-h1` などになる。
   * @default 'mm-mkdn-'
   */
  classPrefix?: string;
  /**
   * `true` の場合、{@link markdownToHtml} の戻り値の先頭に
   * 目次（TOC）の HTML を含める。
   * @default false
   */
  toc?: boolean;
  /**
   * `true` の場合、フェンス付きコードブロック・インラインコードスパンの外側にある
   * 生の HTML タグをエスケープせずそのまま出力する（行頭が HTML タグの行は
   * 独立した HTML ブロックとして扱われる）。
   * 信頼できない入力（ユーザー投稿など）を渡す場合は XSS のリスクがあるため
   * 有効にしないこと。
   * @default false
   */
  allowHtml?: boolean;
}

/** 目次（TOC）の 1 項目を表す。 */
export interface TocItem {
  /** 見出しレベル（1〜6）。 */
  level: number;
  /** 見出しのテキスト。 */
  text: string;
  /** 見出しに付与されたアンカー ID。 */
  id: string;
}

/** {@link render} の戻り値。 */
export interface RenderResult {
  /** 本文の HTML。 */
  html: string;
  /** 抽出された見出しの一覧。 */
  toc: TocItem[];
  /** 目次（TOC）の HTML。見出しが無い場合は空文字列。 */
  tocHtml: string;
}

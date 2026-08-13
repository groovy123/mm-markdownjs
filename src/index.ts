import { parseBlocks } from './blocks.js';
import { renderToc } from './toc.js';
import type { MarkdownOptions, RenderResult } from './types.js';

/** クラスプレフィックスの既定値。 */
export const DEFAULT_CLASS_PREFIX = 'mm-mkdn-';

/**
 * マークダウン文字列を解析し、本文 HTML・見出し一覧・目次 HTML を返す。
 *
 * @param markdown - 解析対象のマークダウン文字列。
 * @param options - 変換オプション。
 * @returns 本文・目次を含む解析結果。
 *
 * @example
 * ```ts
 * const { html, toc, tocHtml } = render('# Hello');
 * ```
 */
export function render(markdown: string, options: MarkdownOptions = {}): RenderResult {
  const prefix = options.classPrefix ?? DEFAULT_CLASS_PREFIX;
  const allowHtml = options.allowHtml ?? false;
  const { html, toc } = parseBlocks(markdown ?? '', prefix, allowHtml);
  return { html, toc, tocHtml: renderToc(toc, prefix) };
}

/**
 * マークダウン文字列を HTML に変換する。
 *
 * @param markdown - 解析対象のマークダウン文字列。
 * @param options - 変換オプション。`toc` を `true` にすると先頭に目次を付与する。
 *   `allowHtml` を `true` にすると生の HTML タグをエスケープせず出力する。
 * @returns HTML 文字列。
 *
 * @example
 * ```ts
 * markdownToHtml('# Hello\n\nworld');
 * // => '<h1 class="mm-mkdn-h1" id="hello">Hello</h1>\n<p class="mm-mkdn-p">world</p>'
 * ```
 */
export function markdownToHtml(markdown: string, options: MarkdownOptions = {}): string {
  const result = render(markdown, options);
  return options.toc && result.tocHtml ? `${result.tocHtml}\n${result.html}` : result.html;
}

export type { MarkdownOptions, RenderResult, TocItem } from './types.js';
export default markdownToHtml;

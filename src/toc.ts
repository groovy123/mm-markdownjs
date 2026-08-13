import { escapeHtml } from './escape.js';
import type { TocItem } from './types.js';

/**
 * 見出し一覧から目次（TOC）の HTML を生成する。
 * 各見出しは対応するアンカーへのリンクになる。
 *
 * @param toc - 見出し一覧。
 * @param prefix - 生成するタグのクラスプレフィックス。
 * @returns 目次の HTML。見出しが無い場合は空文字列。
 */
export function renderToc(toc: TocItem[], prefix: string): string {
  if (toc.length === 0) {
    return '';
  }
  const items = toc
    .map(
      (item) =>
        `<li class="${prefix}toc-item ${prefix}toc-level-${item.level}">` +
        `<a class="${prefix}toc-link" href="#${item.id}">${escapeHtml(item.text)}</a></li>`,
    )
    .join('');
  return `<nav class="${prefix}toc"><ul class="${prefix}toc-list">${items}</ul></nav>`;
}

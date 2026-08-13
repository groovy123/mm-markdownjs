/**
 * HTML として安全に出力できるよう特殊文字をエスケープする。
 *
 * @param text - エスケープ対象の文字列。
 * @returns エスケープ済みの文字列。
 */
export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * 見出しテキストからアンカー ID 用のスラッグを生成する。
 * 英数字・Unicode 文字・空白以外を除去し、空白をハイフンに変換する。
 *
 * @param text - 元になる見出しテキスト。
 * @returns スラッグ文字列。
 */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\wÀ-￿\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');
}

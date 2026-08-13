import { escapeHtml } from './escape.js';

interface InlineSegment {
  /** コードスパン（バッククォート区間）かどうか。 */
  code: boolean;
  text: string;
}

/**
 * インラインコード（`` `code` ``）の区間とそれ以外に分割する。
 * コード区間内ではマークダウン記法を解釈しないため、先に切り出す。
 */
function splitCodeSpans(text: string): InlineSegment[] {
  const segments: InlineSegment[] = [];
  const regex = /`([^`]+)`/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ code: false, text: text.slice(lastIndex, match.index) });
    }
    segments.push({ code: true, text: match[1] });
    lastIndex = match.index + match[0].length;
  }
  if (lastIndex < text.length) {
    segments.push({ code: false, text: text.slice(lastIndex) });
  }
  return segments;
}

/**
 * コードスパン以外のテキストに、画像・リンク・強調などのインライン記法を適用する。
 * `allowHtml` が false（既定）の場合は、先に HTML エスケープしてから記法を変換する。
 * `allowHtml` が true の場合は生の HTML タグをエスケープせずそのまま残す。
 */
function renderInlineText(text: string, prefix: string, allowHtml: boolean): string {
  return (allowHtml ? text : escapeHtml(text))
    .replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, `<img class="${prefix}img" src="$2" alt="$1" />`)
    .replace(/\[([^\]]*)\]\(([^)\s]+)\)/g, `<a class="${prefix}a" href="$2">$1</a>`)
    .replace(/~~([^~]+)~~/g, `<del class="${prefix}del">$1</del>`)
    .replace(/\*\*([^*]+)\*\*/g, `<strong class="${prefix}strong">$1</strong>`)
    .replace(/__([^_]+)__/g, `<strong class="${prefix}strong">$1</strong>`)
    .replace(/\*([^*]+)\*/g, `<em class="${prefix}em">$1</em>`)
    .replace(/(?<![\w])_([^_]+)_(?![\w])/g, `<em class="${prefix}em">$1</em>`);
}

/**
 * インライン記法を含むテキストを HTML に変換する。
 * コードスパン（`` `code` ``）の中身は `allowHtml` の値に関わらず常にエスケープされる。
 *
 * @param text - 変換対象のテキスト。
 * @param prefix - 生成するタグのクラスプレフィックス。
 * @param allowHtml - true の場合、コードスパン以外に含まれる生の HTML タグをエスケープせず出力する。
 * @returns 変換後の HTML 文字列。
 */
export function renderInline(text: string, prefix: string, allowHtml = false): string {
  return splitCodeSpans(text)
    .map((segment) =>
      segment.code
        ? `<code class="${prefix}code-inline">${escapeHtml(segment.text)}</code>`
        : renderInlineText(segment.text, prefix, allowHtml),
    )
    .join('');
}

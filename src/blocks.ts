import { escapeHtml, slugify } from './escape.js';
import { renderInline } from './inline.js';
import type { TocItem } from './types.js';

/** ブロック解析の結果。 */
export interface ParseResult {
  /** 本文の HTML。 */
  html: string;
  /** 抽出された見出しの一覧。 */
  toc: TocItem[];
}

const HEADING = /^(#{1,6})\s+(.*)$/;
const FENCE = /^```/;
const HR = /^(?:-{3,}|\*{3,}|_{3,})\s*$/;
const BLOCKQUOTE = /^>\s?/;
const UL_ITEM = /^[-*+]\s+(.*)$/;
const OL_ITEM = /^\d+\.\s+(.*)$/;
const LIST_ITEM = /^(\s*)(?:([-*+])|\d+\.)\s+(.*)$/;
const ALERT_MARKER = /^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*$/i;
const HTML_TAG_START = /^<\/?[a-zA-Z][a-zA-Z0-9-]*(?:\s[^>]*)?\/?>/;

/** セル揃えの指定。 */
type TableAlign = 'left' | 'center' | 'right' | null;

/** GitHub Alerts 記法の種別。 */
type AlertType = 'note' | 'tip' | 'important' | 'warning' | 'caution';

/** Alert 種別ごとの見出しラベル。 */
const ALERT_TITLES: Record<AlertType, string> = {
  note: 'Note',
  tip: 'Tip',
  important: 'Important',
  warning: 'Warning',
  caution: 'Caution',
};

/** 与えられた行がいずれかのブロックの開始かどうかを判定する。 */
function isBlockStart(lines: string[], index: number, allowHtml: boolean): boolean {
  const line = lines[index];
  return (
    HEADING.test(line) ||
    FENCE.test(line.trim()) ||
    HR.test(line) ||
    BLOCKQUOTE.test(line) ||
    UL_ITEM.test(line) ||
    OL_ITEM.test(line) ||
    isTableStart(lines, index) ||
    isHtmlBlockStart(line, allowHtml)
  );
}

/**
 * 行が生 HTML ブロックの開始かどうかを判定する。
 * `allowHtml` が true のときのみ、行頭が HTML タグ（例: `<div>`, `</div>`, `<br/>`）
 * で始まる行を HTML ブロックの開始とみなす。
 */
function isHtmlBlockStart(line: string, allowHtml: boolean): boolean {
  return allowHtml && HTML_TAG_START.test(line);
}

/** 重複しないアンカー ID を生成する。 */
function uniqueId(base: string, used: Map<string, number>): string {
  const slug = base || 'section';
  const count = used.get(slug) ?? 0;
  used.set(slug, count + 1);
  return count === 0 ? slug : `${slug}-${count}`;
}

/**
 * マークダウン文字列をブロック単位で解析し、HTML と目次情報を生成する。
 *
 * @param markdown - 解析対象のマークダウン文字列。
 * @param prefix - 生成するタグのクラスプレフィックス。
 * @param allowHtml - true の場合、行頭が HTML タグの行は生 HTML ブロックとしてそのまま出力し、
 *   段落等のインラインテキストに含まれる HTML タグもエスケープしない。
 *   フェンス付きコードブロックとインラインコードスパンの中身は常にエスケープされる。
 * @returns 本文 HTML と見出し一覧。
 */
export function parseBlocks(markdown: string, prefix: string, allowHtml = false): ParseResult {
  const lines = markdown.replace(/\r\n?/g, '\n').split('\n');
  const out: string[] = [];
  const toc: TocItem[] = [];
  const usedIds = new Map<string, number>();
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    if (/^\s*$/.test(line)) {
      i++;
      continue;
    }
    if (isHtmlBlockStart(line, allowHtml)) {
      i = appendHtmlBlock(lines, i, out);
      continue;
    }
    if (FENCE.test(line.trim())) {
      i = appendCodeBlock(lines, i, prefix, out);
      continue;
    }
    if (HEADING.test(line)) {
      i = appendHeading(line, i, prefix, out, toc, usedIds, allowHtml);
      continue;
    }
    if (HR.test(line)) {
      out.push(`<hr class="${prefix}hr" />`);
      i++;
      continue;
    }
    if (BLOCKQUOTE.test(line)) {
      i = appendBlockquote(lines, i, prefix, out, allowHtml);
      continue;
    }
    if (isTableStart(lines, i)) {
      i = appendTable(lines, i, prefix, out, allowHtml);
      continue;
    }
    if (UL_ITEM.test(line) || OL_ITEM.test(line)) {
      i = appendList(lines, i, prefix, out, allowHtml);
      continue;
    }
    i = appendParagraph(lines, i, prefix, out, allowHtml);
  }

  return { html: out.join('\n'), toc };
}

/**
 * 生 HTML ブロック（`allowHtml` 有効時のみ）を処理し、次の行インデックスを返す。
 * 空行までの行をエスケープや記法変換をせずそのまま出力する。
 */
function appendHtmlBlock(lines: string[], start: number, out: string[]): number {
  let i = start;
  const raw: string[] = [];
  while (i < lines.length && !/^\s*$/.test(lines[i])) {
    raw.push(lines[i]);
    i++;
  }
  out.push(raw.join('\n'));
  return i;
}

/**
 * フェンス付きコードブロックを処理し、次の行インデックスを返す。
 * 言語指定が `mermaid` の場合は、Mermaid.js が既定のセレクタ（`.mermaid`）で
 * 検出できるよう `<pre class="mermaid">` として出力する（実際の図としての
 * 描画は行わず、呼び出し側で Mermaid.js 等を読み込んで実行する想定）。
 */
function appendCodeBlock(lines: string[], start: number, prefix: string, out: string[]): number {
  const lang = lines[start].trim().slice(3).trim();
  let i = start + 1;
  const code: string[] = [];
  while (i < lines.length && !FENCE.test(lines[i].trim())) {
    code.push(lines[i]);
    i++;
  }
  const escaped = escapeHtml(code.join('\n'));
  if (lang === 'mermaid') {
    out.push(`<pre class="${prefix}mermaid mermaid">${escaped}</pre>`);
    return i < lines.length ? i + 1 : i;
  }
  const langClass = lang ? ` ${prefix}lang-${lang}` : '';
  out.push(`<pre class="${prefix}pre"><code class="${prefix}code${langClass}">${escaped}</code></pre>`);
  return i < lines.length ? i + 1 : i;
}

/** 見出しを処理し、目次へ登録して次の行インデックスを返す。 */
function appendHeading(
  line: string,
  start: number,
  prefix: string,
  out: string[],
  toc: TocItem[],
  usedIds: Map<string, number>,
  allowHtml: boolean,
): number {
  const match = HEADING.exec(line)!;
  const level = match[1].length;
  const text = match[2].replace(/\s+#+\s*$/, '').trim();
  const id = uniqueId(slugify(text), usedIds);
  out.push(
    `<h${level} class="${prefix}h${level}" id="${id}">${renderInline(text, prefix, allowHtml)}</h${level}>`,
  );
  toc.push({ level, text, id });
  return start + 1;
}

/**
 * 引用ブロックを処理し、次の行インデックスを返す。
 * 先頭行が `[!NOTE]` などの GitHub Alerts マーカーの場合は、種別ごとの
 * クラス（例: `mm-mkdn-note`）を持つ `<div>` に変換する。
 */
function appendBlockquote(
  lines: string[],
  start: number,
  prefix: string,
  out: string[],
  allowHtml: boolean,
): number {
  let i = start;
  const inner: string[] = [];
  while (i < lines.length && BLOCKQUOTE.test(lines[i])) {
    inner.push(lines[i].replace(BLOCKQUOTE, ''));
    i++;
  }

  const markerMatch = inner.length > 0 ? ALERT_MARKER.exec(inner[0].trim()) : null;
  if (markerMatch) {
    const type = markerMatch[1].toLowerCase() as AlertType;
    const bodyHtml = parseBlocks(inner.slice(1).join('\n'), prefix, allowHtml).html;
    out.push(
      `<div class="${prefix}${type}"><p class="${prefix}alert-title">${ALERT_TITLES[type]}</p>${bodyHtml}</div>`,
    );
    return i;
  }

  const innerHtml = parseBlocks(inner.join('\n'), prefix, allowHtml).html;
  out.push(`<blockquote class="${prefix}blockquote">${innerHtml}</blockquote>`);
  return i;
}

/** リスト項目 1 行分の情報。 */
interface ListItemMatch {
  /** インデント幅（半角スペース換算の文字数）。 */
  indent: number;
  /** 順序付きリストの項目かどうか。 */
  ordered: boolean;
  /** マーカーを除いた項目本文。 */
  text: string;
}

/** 行がリスト項目かどうかを判定し、インデント・種別・本文を抽出する。 */
function matchListItem(line: string): ListItemMatch | null {
  const match = LIST_ITEM.exec(line);
  if (!match) {
    return null;
  }
  return {
    indent: match[1].length,
    ordered: match[2] === undefined,
    text: match[3].trim(),
  };
}

/** リスト（順序付き／順序なし）を処理し、次の行インデックスを返す。 */
function appendList(
  lines: string[],
  start: number,
  prefix: string,
  out: string[],
  allowHtml: boolean,
): number {
  const { html, next } = parseListLevel(lines, start, prefix, 1, allowHtml);
  out.push(html);
  return next;
}

/**
 * 指定インデントのリストを 1 階層分解析する。ネストしたリストは再帰的に処理し、
 * 生成するタグのクラス名末尾に階層番号（level）を付与する。
 */
function parseListLevel(
  lines: string[],
  start: number,
  prefix: string,
  level: number,
  allowHtml: boolean,
): { html: string; next: number } {
  const first = matchListItem(lines[start])!;
  const indent = first.indent;
  const ordered = first.ordered;
  const tag = ordered ? 'ol' : 'ul';
  const items: string[] = [];
  let i = start;

  while (i < lines.length) {
    const current = matchListItem(lines[i]);
    if (!current || current.indent !== indent || current.ordered !== ordered) {
      break;
    }
    let itemHtml = renderInline(current.text, prefix, allowHtml);
    i++;

    const nextItem = i < lines.length ? matchListItem(lines[i]) : null;
    if (nextItem && nextItem.indent > indent) {
      const nested = parseListLevel(lines, i, prefix, level + 1, allowHtml);
      itemHtml += nested.html;
      i = nested.next;
    }
    items.push(`<li class="${prefix}li">${itemHtml}</li>`);
  }

  return {
    html: `<${tag} class="${prefix}${tag}-${level}">${items.join('')}</${tag}>`,
    next: i,
  };
}

/** 段落を処理し、次の行インデックスを返す。 */
function appendParagraph(
  lines: string[],
  start: number,
  prefix: string,
  out: string[],
  allowHtml: boolean,
): number {
  let i = start;
  const buffer: string[] = [];
  while (i < lines.length && !/^\s*$/.test(lines[i]) && !isBlockStart(lines, i, allowHtml)) {
    buffer.push(lines[i].trim());
    i++;
  }
  out.push(`<p class="${prefix}p">${renderInline(buffer.join('\n'), prefix, allowHtml)}</p>`);
  return i;
}

/** テーブルの行をセル文字列の配列に分割する。エスケープされたパイプ（`\|`）はセル内の文字として扱う。 */
function splitTableRow(line: string): string[] {
  let trimmed = line.trim();
  if (trimmed.startsWith('|')) {
    trimmed = trimmed.slice(1);
  }
  if (trimmed.endsWith('|') && !trimmed.endsWith('\\|')) {
    trimmed = trimmed.slice(0, -1);
  }
  return trimmed.split(/(?<!\\)\|/).map((cell) => cell.trim().replace(/\\\|/g, '|'));
}

/** 行がテーブルの区切り行（例: `| --- | :---: |`）かどうかを判定する。 */
function isTableSeparatorRow(line: string): boolean {
  if (!line.includes('|') || !line.includes('-')) {
    return false;
  }
  const cells = splitTableRow(line);
  return cells.length > 0 && cells.every((cell) => /^:?-+:?$/.test(cell));
}

/** 指定インデックスの行がテーブルの開始（ヘッダー行＋区切り行）かどうかを判定する。 */
function isTableStart(lines: string[], index: number): boolean {
  return (
    lines[index].includes('|') &&
    index + 1 < lines.length &&
    isTableSeparatorRow(lines[index + 1])
  );
}

/** 区切り行の 1 セルからセル揃え指定を読み取る。 */
function parseAlign(spec: string): TableAlign {
  const left = spec.startsWith(':');
  const right = spec.endsWith(':');
  if (left && right) {
    return 'center';
  }
  if (right) {
    return 'right';
  }
  if (left) {
    return 'left';
  }
  return null;
}

/** セル揃えに対応するクラス名（先頭に半角スペース付き）を返す。指定が無ければ空文字列。 */
function alignClass(align: TableAlign, prefix: string): string {
  return align ? ` ${prefix}text-${align}` : '';
}

/** テーブルを処理し、次の行インデックスを返す。 */
function appendTable(
  lines: string[],
  start: number,
  prefix: string,
  out: string[],
  allowHtml: boolean,
): number {
  const headerCells = splitTableRow(lines[start]);
  const aligns = splitTableRow(lines[start + 1]).map(parseAlign);
  let i = start + 2;
  const bodyRows: string[][] = [];
  while (i < lines.length && !/^\s*$/.test(lines[i]) && lines[i].includes('|')) {
    bodyRows.push(splitTableRow(lines[i]));
    i++;
  }

  const headHtml = headerCells
    .map(
      (cell, idx) =>
        `<th class="${prefix}th${alignClass(aligns[idx] ?? null, prefix)}">${renderInline(cell, prefix, allowHtml)}</th>`,
    )
    .join('');
  const bodyHtml = bodyRows
    .map((row) => {
      const cellsHtml = row
        .map(
          (cell, idx) =>
            `<td class="${prefix}td${alignClass(aligns[idx] ?? null, prefix)}">${renderInline(cell, prefix, allowHtml)}</td>`,
        )
        .join('');
      return `<tr class="${prefix}tr">${cellsHtml}</tr>`;
    })
    .join('');

  out.push(
    `<table class="${prefix}table"><thead><tr class="${prefix}tr">${headHtml}</tr></thead><tbody>${bodyHtml}</tbody></table>`,
  );
  return i;
}

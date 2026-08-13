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

/** 与えられた行がいずれかのブロックの開始かどうかを判定する。 */
function isBlockStart(line: string): boolean {
  return (
    HEADING.test(line) ||
    FENCE.test(line.trim()) ||
    HR.test(line) ||
    BLOCKQUOTE.test(line) ||
    UL_ITEM.test(line) ||
    OL_ITEM.test(line)
  );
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
 * @returns 本文 HTML と見出し一覧。
 */
export function parseBlocks(markdown: string, prefix: string): ParseResult {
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
    if (FENCE.test(line.trim())) {
      i = appendCodeBlock(lines, i, prefix, out);
      continue;
    }
    if (HEADING.test(line)) {
      i = appendHeading(line, i, prefix, out, toc, usedIds);
      continue;
    }
    if (HR.test(line)) {
      out.push(`<hr class="${prefix}hr" />`);
      i++;
      continue;
    }
    if (BLOCKQUOTE.test(line)) {
      i = appendBlockquote(lines, i, prefix, out);
      continue;
    }
    if (UL_ITEM.test(line) || OL_ITEM.test(line)) {
      i = appendList(lines, i, prefix, out);
      continue;
    }
    i = appendParagraph(lines, i, prefix, out);
  }

  return { html: out.join('\n'), toc };
}

/** フェンス付きコードブロックを処理し、次の行インデックスを返す。 */
function appendCodeBlock(lines: string[], start: number, prefix: string, out: string[]): number {
  const lang = lines[start].trim().slice(3).trim();
  let i = start + 1;
  const code: string[] = [];
  while (i < lines.length && !FENCE.test(lines[i].trim())) {
    code.push(lines[i]);
    i++;
  }
  const langClass = lang ? ` ${prefix}lang-${lang}` : '';
  out.push(
    `<pre class="${prefix}pre"><code class="${prefix}code${langClass}">${escapeHtml(code.join('\n'))}</code></pre>`,
  );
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
): number {
  const match = HEADING.exec(line)!;
  const level = match[1].length;
  const text = match[2].replace(/\s+#+\s*$/, '').trim();
  const id = uniqueId(slugify(text), usedIds);
  out.push(
    `<h${level} class="${prefix}h${level}" id="${id}">${renderInline(text, prefix)}</h${level}>`,
  );
  toc.push({ level, text, id });
  return start + 1;
}

/** 引用ブロックを処理し、次の行インデックスを返す。 */
function appendBlockquote(lines: string[], start: number, prefix: string, out: string[]): number {
  let i = start;
  const inner: string[] = [];
  while (i < lines.length && BLOCKQUOTE.test(lines[i])) {
    inner.push(lines[i].replace(BLOCKQUOTE, ''));
    i++;
  }
  const innerHtml = parseBlocks(inner.join('\n'), prefix).html;
  out.push(`<blockquote class="${prefix}blockquote">${innerHtml}</blockquote>`);
  return i;
}

/** リスト（順序付き／順序なし）を処理し、次の行インデックスを返す。 */
function appendList(lines: string[], start: number, prefix: string, out: string[]): number {
  const ordered = OL_ITEM.test(lines[start]);
  const itemRe = ordered ? OL_ITEM : UL_ITEM;
  const tag = ordered ? 'ol' : 'ul';
  let i = start;
  const items: string[] = [];
  while (i < lines.length && itemRe.test(lines[i])) {
    const text = itemRe.exec(lines[i])![1].trim();
    items.push(`<li class="${prefix}li">${renderInline(text, prefix)}</li>`);
    i++;
  }
  out.push(`<${tag} class="${prefix}${tag}">${items.join('')}</${tag}>`);
  return i;
}

/** 段落を処理し、次の行インデックスを返す。 */
function appendParagraph(lines: string[], start: number, prefix: string, out: string[]): number {
  let i = start;
  const buffer: string[] = [];
  while (i < lines.length && !/^\s*$/.test(lines[i]) && !isBlockStart(lines[i])) {
    buffer.push(lines[i].trim());
    i++;
  }
  out.push(`<p class="${prefix}p">${renderInline(buffer.join('\n'), prefix)}</p>`);
  return i;
}

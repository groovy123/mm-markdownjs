import { describe, expect, it } from 'vitest';
import markdownToHtml, {
  DEFAULT_CLASS_PREFIX,
  render,
} from '../src/index.js';

describe('markdownToHtml - 見出し', () => {
  it('h1〜h6 にプレフィックス付きクラスと id を付与する', () => {
    expect(markdownToHtml('# Title')).toBe(
      '<h1 class="mm-mkdn-h1" id="title">Title</h1>',
    );
    expect(markdownToHtml('### Sub')).toBe(
      '<h3 class="mm-mkdn-h3" id="sub">Sub</h3>',
    );
  });

  it('既定のプレフィックスは mm-mkdn- である', () => {
    expect(DEFAULT_CLASS_PREFIX).toBe('mm-mkdn-');
    expect(markdownToHtml('## Heading')).toContain('class="mm-mkdn-h2"');
  });

  it('classPrefix オプションでプレフィックスを変更できる', () => {
    expect(markdownToHtml('# Title', { classPrefix: 'x-' })).toBe(
      '<h1 class="x-h1" id="title">Title</h1>',
    );
  });

  it('重複する見出しには一意な id を割り当てる', () => {
    const html = markdownToHtml('# Dup\n\n# Dup');
    expect(html).toContain('id="dup"');
    expect(html).toContain('id="dup-1"');
  });

  it('日本語の見出しも id を生成できる', () => {
    expect(markdownToHtml('# 概要')).toContain('id="概要"');
  });
});

describe('markdownToHtml - インライン記法', () => {
  it('太字・斜体・インラインコードを変換する', () => {
    expect(markdownToHtml('text **bold**')).toContain(
      '<strong class="mm-mkdn-strong">bold</strong>',
    );
    expect(markdownToHtml('text *em*')).toContain(
      '<em class="mm-mkdn-em">em</em>',
    );
    expect(markdownToHtml('text `code`')).toContain(
      '<code class="mm-mkdn-code-inline">code</code>',
    );
  });

  it('リンクと画像を変換する', () => {
    expect(markdownToHtml('[site](https://example.com)')).toContain(
      '<a class="mm-mkdn-a" href="https://example.com">site</a>',
    );
    expect(markdownToHtml('![alt](img.png)')).toContain(
      '<img class="mm-mkdn-img" src="img.png" alt="alt" />',
    );
  });

  it('コードスパン内の記法は解釈しない', () => {
    expect(markdownToHtml('`**not bold**`')).toContain(
      '<code class="mm-mkdn-code-inline">**not bold**</code>',
    );
  });

  it('取り消し線を変換する', () => {
    expect(markdownToHtml('text ~~deleted~~')).toContain(
      '<del class="mm-mkdn-del">deleted</del>',
    );
  });

  it('コードスパン内の取り消し線記法は解釈しない', () => {
    expect(markdownToHtml('`~~not deleted~~`')).toContain(
      '<code class="mm-mkdn-code-inline">~~not deleted~~</code>',
    );
  });
});

describe('markdownToHtml - ブロック', () => {
  it('段落を変換する', () => {
    expect(markdownToHtml('hello world')).toBe(
      '<p class="mm-mkdn-p">hello world</p>',
    );
  });

  it('順序なしリストを変換する', () => {
    expect(markdownToHtml('- a\n- b')).toBe(
      '<ul class="mm-mkdn-ul-1"><li class="mm-mkdn-li">a</li><li class="mm-mkdn-li">b</li></ul>',
    );
  });

  it('順序付きリストを変換する', () => {
    expect(markdownToHtml('1. a\n2. b')).toContain('<ol class="mm-mkdn-ol-1">');
  });

  it('ネストした順序なしリストは階層番号付きのクラスを持つ', () => {
    const html = markdownToHtml(
      '- 項目A\n- 項目B\n  - ネストした項目B-1\n  - ネストした項目B-2\n- 項目C',
    );
    expect(html).toBe(
      '<ul class="mm-mkdn-ul-1">' +
        '<li class="mm-mkdn-li">項目A</li>' +
        '<li class="mm-mkdn-li">項目B' +
        '<ul class="mm-mkdn-ul-2">' +
        '<li class="mm-mkdn-li">ネストした項目B-1</li>' +
        '<li class="mm-mkdn-li">ネストした項目B-2</li>' +
        '</ul></li>' +
        '<li class="mm-mkdn-li">項目C</li>' +
        '</ul>',
    );
  });

  it('ネストした順序付きリストは階層番号付きのクラスを持つ', () => {
    const html = markdownToHtml(
      '1. 最初のステップ\n2. 次のステップ\n   1. サブステップ\n   2. サブステップ\n3. 最後のステップ',
    );
    expect(html).toBe(
      '<ol class="mm-mkdn-ol-1">' +
        '<li class="mm-mkdn-li">最初のステップ</li>' +
        '<li class="mm-mkdn-li">次のステップ' +
        '<ol class="mm-mkdn-ol-2">' +
        '<li class="mm-mkdn-li">サブステップ</li>' +
        '<li class="mm-mkdn-li">サブステップ</li>' +
        '</ol></li>' +
        '<li class="mm-mkdn-li">最後のステップ</li>' +
        '</ol>',
    );
  });

  it('3階層以上ネストしても階層番号が積み上がる', () => {
    const html = markdownToHtml('- a\n  - b\n    - c');
    expect(html).toBe(
      '<ul class="mm-mkdn-ul-1"><li class="mm-mkdn-li">a' +
        '<ul class="mm-mkdn-ul-2"><li class="mm-mkdn-li">b' +
        '<ul class="mm-mkdn-ul-3"><li class="mm-mkdn-li">c</li></ul>' +
        '</li></ul></li></ul>',
    );
  });

  it('フェンス付きコードブロックを変換する', () => {
    const html = markdownToHtml('```ts\nconst a = 1;\n```');
    expect(html).toContain('<pre class="mm-mkdn-pre">');
    expect(html).toContain('<code class="mm-mkdn-code mm-mkdn-lang-ts">');
    expect(html).toContain('const a = 1;');
  });

  it('mermaid のフェンス付きコードブロックを class="mermaid" の pre に変換する', () => {
    const html = markdownToHtml('```mermaid\nflowchart LR\n  A --> B\n```');
    expect(html).toBe(
      '<pre class="mm-mkdn-mermaid mermaid">flowchart LR\n  A --&gt; B</pre>',
    );
  });

  it('mermaid コードブロック内の HTML 特殊文字はエスケープされる', () => {
    const html = markdownToHtml('```mermaid\n<script>alert(1)</script>\n```');
    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;script&gt;');
  });

  it('引用ブロックを変換する', () => {
    expect(markdownToHtml('> quote')).toContain(
      '<blockquote class="mm-mkdn-blockquote">',
    );
  });

  it('GitHub Alerts の各種別をクラス付き div に変換する', () => {
    const cases: Array<[string, string, string]> = [
      ['[!NOTE]', 'mm-mkdn-note', 'Note'],
      ['[!TIP]', 'mm-mkdn-tip', 'Tip'],
      ['[!IMPORTANT]', 'mm-mkdn-important', 'Important'],
      ['[!WARNING]', 'mm-mkdn-warning', 'Warning'],
      ['[!CAUTION]', 'mm-mkdn-caution', 'Caution'],
    ];
    for (const [marker, className, title] of cases) {
      const html = markdownToHtml(`> ${marker}\n> 本文です`);
      expect(html).toBe(
        `<div class="${className}"><p class="mm-mkdn-alert-title">${title}</p>` +
          '<p class="mm-mkdn-p">本文です</p></div>',
      );
    }
  });

  it('Alerts の本文には複数行・インライン記法を含められる', () => {
    const html = markdownToHtml('> [!WARNING]\n> **重要**な内容です\n> 2行目');
    expect(html).toContain('<div class="mm-mkdn-warning">');
    expect(html).toContain('<strong class="mm-mkdn-strong">重要</strong>');
    expect(html).toContain('2行目');
  });

  it('マーカーの無い通常の引用は従来通り blockquote になる', () => {
    const html = markdownToHtml('> [!UNKNOWN]\n> note');
    expect(html).toContain('<blockquote class="mm-mkdn-blockquote">');
    expect(html).not.toContain('mm-mkdn-note');
  });

  it('水平線を変換する', () => {
    expect(markdownToHtml('---')).toBe('<hr class="mm-mkdn-hr" />');
  });

  it('テーブルを table タグに変換する', () => {
    const html = markdownToHtml('| A | B |\n| --- | --- |\n| 1 | 2 |');
    expect(html).toBe(
      '<table class="mm-mkdn-table">' +
        '<thead><tr class="mm-mkdn-tr">' +
        '<th class="mm-mkdn-th">A</th>' +
        '<th class="mm-mkdn-th">B</th>' +
        '</tr></thead>' +
        '<tbody>' +
        '<tr class="mm-mkdn-tr"><td class="mm-mkdn-td">1</td><td class="mm-mkdn-td">2</td></tr>' +
        '</tbody></table>',
    );
  });

  it('先頭・末尾のパイプを省略したテーブルも解析できる', () => {
    const html = markdownToHtml('A | B\n--- | ---\n1 | 2');
    expect(html).toContain('<table class="mm-mkdn-table">');
    expect(html).toContain('<th class="mm-mkdn-th">A</th>');
    expect(html).toContain('<td class="mm-mkdn-td">1</td>');
  });

  it('区切り行の : でセル揃えを指定できる', () => {
    const html = markdownToHtml('| L | C | R |\n| :--- | :---: | ---: |\n| a | b | c |');
    expect(html).toContain('<th class="mm-mkdn-th mm-mkdn-text-left">L</th>');
    expect(html).toContain('<th class="mm-mkdn-th mm-mkdn-text-center">C</th>');
    expect(html).toContain('<th class="mm-mkdn-th mm-mkdn-text-right">R</th>');
  });

  it('テーブルのセル内でインライン記法を解釈する', () => {
    const html = markdownToHtml('| A |\n| --- |\n| **bold** |');
    expect(html).toContain('<strong class="mm-mkdn-strong">bold</strong>');
  });

  it('本文行が無いテーブル（ヘッダーのみ）も変換できる', () => {
    const html = markdownToHtml('| A | B |\n| --- | --- |');
    expect(html).toBe(
      '<table class="mm-mkdn-table">' +
        '<thead><tr class="mm-mkdn-tr">' +
        '<th class="mm-mkdn-th">A</th>' +
        '<th class="mm-mkdn-th">B</th>' +
        '</tr></thead>' +
        '<tbody></tbody></table>',
    );
  });

  it('テーブルの後に続く段落は table に含めない', () => {
    const html = markdownToHtml('| A |\n| --- |\n| 1 |\n\nafter');
    expect(html).toContain('</table>\n<p class="mm-mkdn-p">after</p>');
  });
});

describe('markdownToHtml - エスケープ', () => {
  it('HTML 特殊文字をエスケープする', () => {
    expect(markdownToHtml('a < b & c')).toBe(
      '<p class="mm-mkdn-p">a &lt; b &amp; c</p>',
    );
  });

  it('コードブロック内もエスケープする', () => {
    expect(markdownToHtml('```\n<div>\n```')).toContain('&lt;div&gt;');
  });
});

describe('render - TOC', () => {
  it('見出しから目次情報を抽出する', () => {
    const { toc } = render('# A\n\n## B');
    expect(toc).toEqual([
      { level: 1, text: 'A', id: 'a' },
      { level: 2, text: 'B', id: 'b' },
    ]);
  });

  it('目次 HTML を生成する', () => {
    const { tocHtml } = render('# A');
    expect(tocHtml).toContain('<nav class="mm-mkdn-toc">');
    expect(tocHtml).toContain('href="#a"');
    expect(tocHtml).toContain('mm-mkdn-toc-level-1');
  });

  it('見出しが無い場合 tocHtml は空になる', () => {
    expect(render('just text').tocHtml).toBe('');
  });

  it('toc オプションで本文の先頭に目次を付与する', () => {
    const html = markdownToHtml('# A\n\ntext', { toc: true });
    expect(html.startsWith('<nav class="mm-mkdn-toc">')).toBe(true);
    expect(html).toContain('<h1 class="mm-mkdn-h1" id="a">A</h1>');
  });

  it('toc オプション未指定なら目次を含めない', () => {
    expect(markdownToHtml('# A')).not.toContain('mm-mkdn-toc');
  });
});

describe('markdownToHtml - allowHtml オプション', () => {
  it('既定（未指定）では生の HTML タグをエスケープする', () => {
    expect(markdownToHtml('<div class="custom">raw html</div>')).toBe(
      '<p class="mm-mkdn-p">&lt;div class=&quot;custom&quot;&gt;raw html&lt;/div&gt;</p>',
    );
  });

  it('allowHtml: false を明示しても既定と同じくエスケープする', () => {
    expect(markdownToHtml('<b>x</b>', { allowHtml: false })).toBe(
      '<p class="mm-mkdn-p">&lt;b&gt;x&lt;/b&gt;</p>',
    );
  });

  it('allowHtml: true では行頭の HTML ブロックを独立したブロックとしてそのまま出力する', () => {
    const html = markdownToHtml('<div class="custom">raw html</div>\n\n**bold**', {
      allowHtml: true,
    });
    expect(html).toBe(
      '<div class="custom">raw html</div>\n<p class="mm-mkdn-p"><strong class="mm-mkdn-strong">bold</strong></p>',
    );
  });

  it('allowHtml: true では段落中のインライン HTML タグもエスケープしない', () => {
    const html = markdownToHtml('text <b>bold</b> more', { allowHtml: true });
    expect(html).toBe('<p class="mm-mkdn-p">text <b>bold</b> more</p>');
  });

  it('allowHtml: true でも複数行の閉じタグまでの HTML ブロックはそのまま出力される', () => {
    const html = markdownToHtml('<div>\n<span>inner</span>\n</div>', { allowHtml: true });
    expect(html).toBe('<div>\n<span>inner</span>\n</div>');
  });

  it('allowHtml: true でもフェンス付きコードブロックの中身は常にエスケープされる', () => {
    const html = markdownToHtml('```html\n<div>escaped</div>\n```', { allowHtml: true });
    expect(html).toContain('&lt;div&gt;escaped&lt;/div&gt;');
  });

  it('allowHtml: true でもインラインコードスパンの中身は常にエスケープされる', () => {
    const html = markdownToHtml('`<div>escaped</div>`', { allowHtml: true });
    expect(html).toContain('<code class="mm-mkdn-code-inline">&lt;div&gt;escaped&lt;/div&gt;</code>');
  });

  it('allowHtml: true でもリスト・見出し・テーブル内の HTML タグをエスケープしない', () => {
    expect(markdownToHtml('- <b>item</b>', { allowHtml: true })).toContain('<b>item</b>');
    expect(markdownToHtml('# <b>title</b>', { allowHtml: true })).toContain('<b>title</b>');
    expect(
      markdownToHtml('| A |\n| --- |\n| <b>cell</b> |', { allowHtml: true }),
    ).toContain('<b>cell</b>');
  });
});

describe('markdownToHtml - エッジケース', () => {
  it('空文字列は空文字列を返す', () => {
    expect(markdownToHtml('')).toBe('');
  });

  it('CRLF 改行を正規化する', () => {
    expect(markdownToHtml('# A\r\n\r\ntext')).toBe(
      '<h1 class="mm-mkdn-h1" id="a">A</h1>\n<p class="mm-mkdn-p">text</p>',
    );
  });
});

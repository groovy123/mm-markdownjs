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
});

describe('markdownToHtml - ブロック', () => {
  it('段落を変換する', () => {
    expect(markdownToHtml('hello world')).toBe(
      '<p class="mm-mkdn-p">hello world</p>',
    );
  });

  it('順序なしリストを変換する', () => {
    expect(markdownToHtml('- a\n- b')).toBe(
      '<ul class="mm-mkdn-ul"><li class="mm-mkdn-li">a</li><li class="mm-mkdn-li">b</li></ul>',
    );
  });

  it('順序付きリストを変換する', () => {
    expect(markdownToHtml('1. a\n2. b')).toContain('<ol class="mm-mkdn-ol">');
  });

  it('フェンス付きコードブロックを変換する', () => {
    const html = markdownToHtml('```ts\nconst a = 1;\n```');
    expect(html).toContain('<pre class="mm-mkdn-pre">');
    expect(html).toContain('<code class="mm-mkdn-code mm-mkdn-lang-ts">');
    expect(html).toContain('const a = 1;');
  });

  it('引用ブロックを変換する', () => {
    expect(markdownToHtml('> quote')).toContain(
      '<blockquote class="mm-mkdn-blockquote">',
    );
  });

  it('水平線を変換する', () => {
    expect(markdownToHtml('---')).toBe('<hr class="mm-mkdn-hr" />');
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

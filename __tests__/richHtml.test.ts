import { MAX_FONT_SIZE, MIN_FONT_SIZE, parseRichHtml } from '@/lib/richHtml';

describe('parseRichHtml', () => {
  it('returns nothing for an empty string', () => {
    expect(parseRichHtml('')).toEqual([]);
    expect(parseRichHtml('   ')).toEqual([]);
  });

  it('parses a plain paragraph as one block, one segment', () => {
    expect(parseRichHtml('<p>Hello there</p>')).toEqual([
      { type: 'paragraph', spans: [{ text: 'Hello there' }] },
    ]);
  });

  it('recognises bold, italic and underline from both tags and inline style', () => {
    const blocks = parseRichHtml(
      '<p><b>bold</b> <i>italic</i> <u>underline</u> ' +
        '<span style="font-weight: bold">also bold</span></p>',
    );
    expect(blocks).toEqual([
      {
        type: 'paragraph',
        spans: [
          { text: 'bold', bold: true },
          { text: ' ' },
          { text: 'italic', italic: true },
          { text: ' ' },
          { text: 'underline', underline: true },
          { text: ' ' },
          { text: 'also bold', bold: true },
        ],
      },
    ]);
  });

  it('reads a valid inline color and font size', () => {
    const blocks = parseRichHtml('<p><span style="color:#ff0000; font-size:20px">red</span></p>');
    expect(blocks).toEqual([
      { type: 'paragraph', spans: [{ text: 'red', color: '#ff0000', fontSize: 20 }] },
    ]);
  });

  it('clamps a font size that is outside the supported range', () => {
    const tooBig = parseRichHtml(`<p><span style="font-size:${MAX_FONT_SIZE + 50}px">x</span></p>`);
    expect(tooBig[0]).toMatchObject({ spans: [{ fontSize: MAX_FONT_SIZE }] });

    const tooSmall = parseRichHtml(
      `<p><span style="font-size:${MIN_FONT_SIZE - 5}px">x</span></p>`,
    );
    expect(tooSmall[0]).toMatchObject({ spans: [{ fontSize: MIN_FONT_SIZE }] });
  });

  it('drops a malformed or dangerous color value instead of passing it through', () => {
    const blocks = parseRichHtml('<p><span style="color: url(javascript:alert(1))">x</span></p>');
    expect(blocks).toEqual([{ type: 'paragraph', spans: [{ text: 'x' }] }]);
  });

  it('turns "- " style lines into a bullet list, ignores unknown tags entirely', () => {
    const blocks = parseRichHtml(
      '<ul><li>One</li><li><b>Two</b></li></ul><script>alert(1)</script>',
    );
    expect(blocks).toEqual([
      {
        type: 'list',
        ordered: false,
        items: [[{ text: 'One' }], [{ text: 'Two', bold: true }]],
      },
    ]);
  });

  it('renders an ordered list distinctly from an unordered one', () => {
    const blocks = parseRichHtml('<ol><li>First</li><li>Second</li></ol>');
    expect(blocks).toMatchObject({ 0: { type: 'list', ordered: true } });
  });

  it('keeps a heading level and reads its text alignment', () => {
    const blocks = parseRichHtml('<h2 style="text-align:center">Title</h2>');
    expect(blocks).toEqual([
      { type: 'paragraph', heading: 2, align: 'center', spans: [{ text: 'Title' }] },
    ]);
  });

  it('only keeps an http(s)/mailto link href, dropping anything else', () => {
    const safe = parseRichHtml('<p><a href="https://example.com">go</a></p>');
    expect(safe[0]).toMatchObject({ spans: [{ href: 'https://example.com', underline: true }] });

    const unsafe = parseRichHtml('<p><a href="javascript:alert(1)">go</a></p>');
    expect(unsafe[0]).toEqual({ type: 'paragraph', spans: [{ text: 'go' }] });
  });

  it('folds a bare inline tag with no block wrapper into one implicit paragraph', () => {
    expect(parseRichHtml('<b>bold</b> plain')).toEqual([
      { type: 'paragraph', spans: [{ text: 'bold', bold: true }, { text: ' plain' }] },
    ]);
  });
});

import { ElementType } from 'domelementtype';
import type { ChildNode, Document, Element } from 'domhandler';
import { parseDocument } from 'htmlparser2';

/**
 * Renders the sanitized HTML the admin's rich-text editor saves (event
 * description, announcement body) — see `admin/app.js`'s `sanitizeRichHtml`,
 * which is this parser's other half: the admin only ever writes the tag/style
 * vocabulary this file understands, so nothing here needs to cope with
 * arbitrary web HTML.
 *
 * This never touches a WebView and never executes anything: `htmlparser2`
 * turns the string into a plain data tree, and everything below maps that
 * tree onto native `Text`/`View` props. A tag or style value this file
 * doesn't recognise is simply dropped, never passed through as-is — so bad or
 * unexpected input degrades to plain text, not a crash and not code
 * execution.
 */

export type RichSpan = {
  readonly text: string;
  readonly bold?: boolean;
  readonly italic?: boolean;
  readonly underline?: boolean;
  readonly strikethrough?: boolean;
  readonly color?: string;
  readonly backgroundColor?: string;
  /** Clamped to `[MIN_FONT_SIZE, MAX_FONT_SIZE]`. */
  readonly fontSize?: number;
  /** Present only for an `http(s)`/`mailto` link — anything else is dropped. */
  readonly href?: string;
};

export type TextAlign = 'left' | 'center' | 'right' | 'justify';

export type RichBlock =
  | {
      readonly type: 'paragraph';
      readonly heading?: 2 | 3;
      readonly align?: TextAlign;
      readonly spans: readonly RichSpan[];
    }
  | {
      readonly type: 'list';
      readonly ordered: boolean;
      readonly items: readonly (readonly RichSpan[])[];
    };

export const MIN_FONT_SIZE = 10;
export const MAX_FONT_SIZE = 40;

const HEX_COLOR = /^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
const RGB_COLOR = /^rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*(?:,\s*[\d.]+\s*)?\)$/i;
const NAMED_COLORS = new Set([
  'black',
  'white',
  'red',
  'green',
  'blue',
  'yellow',
  'orange',
  'purple',
  'pink',
  'gray',
  'grey',
  'brown',
  'gold',
  'maroon',
  'navy',
  'teal',
  'transparent',
]);

function isValidColor(value: string): boolean {
  const v = value.trim();
  return HEX_COLOR.test(v) || RGB_COLOR.test(v) || NAMED_COLORS.has(v.toLowerCase());
}

function parseFontSize(value: string): number | undefined {
  const match = /^(\d+(?:\.\d+)?)px$/.exec(value.trim());
  if (!match?.[1]) return undefined;
  const size = Number(match[1]);
  if (!Number.isFinite(size)) return undefined;
  return Math.min(MAX_FONT_SIZE, Math.max(MIN_FONT_SIZE, size));
}

/** Style flags accumulated while walking down into nested tags. */
type InlineState = {
  bold: boolean;
  italic: boolean;
  underline: boolean;
  strikethrough: boolean;
  color?: string;
  backgroundColor?: string;
  fontSize?: number;
  href?: string;
};

const EMPTY_STATE: InlineState = {
  bold: false,
  italic: false,
  underline: false,
  strikethrough: false,
};

function withInlineStyle(styleAttr: string | undefined, state: InlineState): InlineState {
  if (!styleAttr) return state;
  let next = state;
  for (const decl of styleAttr.split(';')) {
    // Split on the first colon only — a value can legitimately contain one
    // (rejected below either way, since none of the properties this app
    // recognises ever validly contain one), a naive `decl.split(':')` would not.
    const colonIndex = decl.indexOf(':');
    if (colonIndex === -1) continue;
    const rawProp = decl.slice(0, colonIndex);
    const rawValue = decl.slice(colonIndex + 1);
    if (!rawProp.trim() || !rawValue.trim()) continue;
    const prop = rawProp.trim().toLowerCase();
    const value = rawValue.trim();

    if (prop === 'color' && isValidColor(value)) next = { ...next, color: value };
    else if (prop === 'background-color' && isValidColor(value))
      next = { ...next, backgroundColor: value };
    else if (prop === 'font-size') {
      const size = parseFontSize(value);
      if (size != null) next = { ...next, fontSize: size };
    } else if (prop === 'font-weight' && /^(bold|[5-9]00)$/i.test(value))
      next = { ...next, bold: true };
    else if (prop === 'font-style' && value.toLowerCase() === 'italic')
      next = { ...next, italic: true };
    else if (prop === 'text-decoration' || prop === 'text-decoration-line') {
      const v = value.toLowerCase();
      next = {
        ...next,
        underline: next.underline || v.includes('underline'),
        strikethrough: next.strikethrough || v.includes('line-through'),
      };
    }
  }
  return next;
}

function withTagState(el: Element, state: InlineState): InlineState {
  let next = withInlineStyle(el.attribs.style, state);
  const tag = el.name.toLowerCase();

  if (tag === 'b' || tag === 'strong') next = { ...next, bold: true };
  if (tag === 'i' || tag === 'em') next = { ...next, italic: true };
  if (tag === 'u') next = { ...next, underline: true };
  if (tag === 's' || tag === 'strike' || tag === 'del') next = { ...next, strikethrough: true };
  if (tag === 'a') {
    const href = (el.attribs.href ?? '').trim();
    if (/^(https?:|mailto:)/i.test(href)) next = { ...next, href, underline: true };
  }
  return next;
}

function textAlignOf(styleAttr: string | undefined): TextAlign | undefined {
  if (!styleAttr) return undefined;
  const match = /text-align\s*:\s*(left|center|right|justify)/i.exec(styleAttr);
  const value = match?.[1]?.toLowerCase();
  return value === 'left' || value === 'center' || value === 'right' || value === 'justify'
    ? value
    : undefined;
}

function toSpan(text: string, state: InlineState): RichSpan {
  return {
    text,
    ...(state.bold ? { bold: true } : {}),
    ...(state.italic ? { italic: true } : {}),
    ...(state.underline ? { underline: true } : {}),
    ...(state.strikethrough ? { strikethrough: true } : {}),
    ...(state.color ? { color: state.color } : {}),
    ...(state.backgroundColor ? { backgroundColor: state.backgroundColor } : {}),
    ...(state.fontSize ? { fontSize: state.fontSize } : {}),
    ...(state.href ? { href: state.href } : {}),
  };
}

function collectSpans(nodes: readonly ChildNode[], state: InlineState, out: RichSpan[]): void {
  for (const node of nodes) {
    if (node.type === ElementType.Text) {
      if (node.data) out.push(toSpan(node.data, state));
    } else if (node.type === ElementType.Tag) {
      const el = node as Element;
      if (el.name.toLowerCase() === 'br') {
        out.push(toSpan('\n', state));
        continue;
      }
      collectSpans(el.children as ChildNode[], withTagState(el, state), out);
    }
  }
}

const BLOCK_TAGS = new Set(['p', 'div', 'blockquote', 'h2', 'h3']);

/**
 * Walks the top-level children of the document (or of a block we've already
 * recursed into isn't a concern — this only ever runs once, on the root),
 * turning recognised block tags into `RichBlock`s and folding any stray
 * inline content (text or a tag with no block wrapper — the editor leaves
 * these after a fresh, single-line edit) into one implicit paragraph.
 */
function collectBlocks(nodes: readonly ChildNode[]): RichBlock[] {
  const blocks: RichBlock[] = [];
  let pending: RichSpan[] = [];

  const flushPending = (): void => {
    if (pending.length) blocks.push({ type: 'paragraph', spans: pending });
    pending = [];
  };

  for (const node of nodes) {
    if (node.type === ElementType.Text) {
      if (node.data.trim()) pending.push(toSpan(node.data, EMPTY_STATE));
      continue;
    }
    if (node.type !== ElementType.Tag) continue;
    const el = node as Element;
    const tag = el.name.toLowerCase();

    if (tag === 'ul' || tag === 'ol') {
      flushPending();
      const items: RichSpan[][] = [];
      for (const child of el.children as ChildNode[]) {
        if (child.type === ElementType.Tag && child.name.toLowerCase() === 'li') {
          const spans: RichSpan[] = [];
          collectSpans(child.children as ChildNode[], EMPTY_STATE, spans);
          if (spans.length) items.push(spans);
        }
      }
      if (items.length) blocks.push({ type: 'list', ordered: tag === 'ol', items });
      continue;
    }

    if (BLOCK_TAGS.has(tag)) {
      flushPending();
      const spans: RichSpan[] = [];
      collectSpans(el.children as ChildNode[], EMPTY_STATE, spans);
      if (spans.length) {
        blocks.push({
          type: 'paragraph',
          ...(tag === 'h2' || tag === 'h3'
            ? { heading: tag === 'h2' ? (2 as const) : (3 as const) }
            : {}),
          ...(textAlignOf(el.attribs.style) ? { align: textAlignOf(el.attribs.style) } : {}),
          spans,
        });
      }
      continue;
    }

    if (tag === 'br') {
      flushPending();
      continue;
    }

    // A bare inline tag with no block wrapper — fold into the current paragraph.
    collectSpans([el], EMPTY_STATE, pending);
  }

  flushPending();
  return blocks;
}

export function parseRichHtml(html: string): RichBlock[] {
  const trimmed = html.trim();
  if (!trimmed) return [];
  const doc = parseDocument(trimmed) as unknown as Document;
  return collectBlocks(doc.children as unknown as ChildNode[]);
}

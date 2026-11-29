'use strict';

/**
 * Rabbani Activities — content admin.
 *
 * A plain, dependency-free page that talks straight to Supabase's REST
 * (PostgREST) and Storage APIs over `fetch`, using the `service_role` key —
 * exactly what `docs/postman/rabbani-activities.postman_collection.json` already
 * does, just with forms and one-click file upload instead of hand-built requests.
 *
 * SECURITY: the service_role key bypasses Row Level Security entirely. It is
 * kept only in this browser's localStorage (see LS_URL/LS_KEY below) — never
 * written to a file, never sent anywhere except the Supabase project you point
 * it at. This page must never be deployed anywhere reachable by anyone else.
 */

/* ---------------------------------------------------------------------------
 * Config storage
 * ------------------------------------------------------------------------ */

const LS_URL = 'ra_admin_supabase_url';
const LS_KEY = 'ra_admin_service_role_key';

function getConfig() {
  return {
    url: (localStorage.getItem(LS_URL) || '').replace(/\/+$/, ''),
    key: localStorage.getItem(LS_KEY) || '',
  };
}

function setConfig(url, key) {
  localStorage.setItem(LS_URL, url.trim().replace(/\/+$/, ''));
  localStorage.setItem(LS_KEY, key.trim());
}

function clearConfig() {
  localStorage.removeItem(LS_URL);
  localStorage.removeItem(LS_KEY);
}

/* ---------------------------------------------------------------------------
 * Small helpers
 * ------------------------------------------------------------------------ */

function escHtml(value) {
  return String(value ?? '').replace(
    /[&<>]/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c],
  );
}

function escAttr(value) {
  return String(value ?? '').replace(
    /[&<>"]/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c],
  );
}

function formatDT(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
}

/** `datetime-local` inputs have no timezone — read/written as the browser's local time. */
function toLocalInputValue(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function safeFileName(file) {
  const clean = file.name.replace(/[^a-zA-Z0-9.\-_]/g, '-');
  return `${Date.now()}-${clean}`;
}

/* ---------------------------------------------------------------------------
 * System-generated ids
 *
 * The person filling in the form never types an id — one is generated here on
 * create, so there is nothing to get wrong or leave blank. It stays readable
 * (a prefix plus a title-derived slug) purely so rows are recognisable when
 * browsing the table directly in Supabase; the random suffix is what actually
 * makes it unique, not the slug.
 * ------------------------------------------------------------------------ */

const ID_PREFIXES = {
  events: 'evt',
  kalam: 'klm',
  shijra: 'shj',
  books: 'bk',
  announcements: 'ann',
};

function slugify(value) {
  return String(value || '')
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '') // strip accents
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
}

function uniqueSuffix() {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

/** Reads the title straight out of the form — called before the payload is collected. */
function generateEntityId(entityKey) {
  const prefix = ID_PREFIXES[entityKey] || entityKey.slice(0, 3);
  const titleInput = document.getElementById('f_title');
  const base = slugify(titleInput && titleInput.value);
  return base ? `${prefix}-${base}-${uniqueSuffix()}` : `${prefix}-${uniqueSuffix()}`;
}

let toastTimer = null;
function toast(message, isError) {
  const el = document.getElementById('toast');
  el.textContent = message;
  el.classList.toggle('error', Boolean(isError));
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.hidden = true;
  }, 3200);
}

/* ---------------------------------------------------------------------------
 * Supabase REST + Storage client
 * ------------------------------------------------------------------------ */

function restHeaders(extra) {
  const { key } = getConfig();
  return Object.assign(
    {
      apikey: key,
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
    },
    extra || {},
  );
}

async function restRequest(path, options) {
  const { url } = getConfig();
  let res;
  try {
    res = await fetch(`${url}${path}`, options);
  } catch (_err) {
    throw new Error(`Could not reach ${url} — check the project URL and your connection.`);
  }
  if (!res.ok) {
    let detail = '';
    try {
      const body = await res.json();
      detail = body.message || body.error_description || body.error || '';
    } catch (_e) {
      /* body wasn't JSON — ignore */
    }
    throw new Error(`${res.status} ${res.statusText}${detail ? ` — ${detail}` : ''}`);
  }
  if (res.status === 204) return null;
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

const restList = (table, query) =>
  restRequest(`/rest/v1/${table}${query || ''}`, { headers: restHeaders() });

const restCreate = (table, row) =>
  restRequest(`/rest/v1/${table}`, {
    method: 'POST',
    headers: restHeaders(),
    body: JSON.stringify(row),
  });

const restUpdate = (table, idCol, id, patch) =>
  restRequest(`/rest/v1/${table}?${idCol}=eq.${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: restHeaders(),
    body: JSON.stringify(patch),
  });

const restDelete = (table, idCol, id) =>
  restRequest(`/rest/v1/${table}?${idCol}=eq.${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: restHeaders(),
  });

/** Uploads to Supabase Storage and returns the resulting public URL. */
async function uploadFile(bucket, path, file) {
  const { url, key } = getConfig();
  let res;
  try {
    res = await fetch(`${url}/storage/v1/object/${bucket}/${path}`, {
      method: 'POST',
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
        'Content-Type': file.type || 'application/octet-stream',
        'x-upsert': 'true',
      },
      body: file,
    });
  } catch (_err) {
    throw new Error(`Upload failed — could not reach ${url}.`);
  }
  if (!res.ok) {
    let detail = '';
    try {
      detail = (await res.json()).message || '';
    } catch (_e) {
      /* ignore */
    }
    throw new Error(`Upload failed: ${res.status}${detail ? ` — ${detail}` : ''}`);
  }
  return `${url}/storage/v1/object/public/${bucket}/${path}`;
}

/* ---------------------------------------------------------------------------
 * Field definitions + entity configs
 * ------------------------------------------------------------------------ */

const f = {
  text: (key, label, opts = {}) => ({ type: 'text', key, label, ...opts }),
  textarea: (key, label, opts = {}) => ({ type: 'textarea', key, label, ...opts }),
  number: (key, label, opts = {}) => ({ type: 'number', key, label, ...opts }),
  checkbox: (key, label, opts = {}) => ({ type: 'checkbox', key, label, ...opts }),
  select: (key, label, options, opts = {}) => ({ type: 'select', key, label, options, ...opts }),
  dynamicSelect: (key, label, opts = {}) => ({ type: 'dynamic-select', key, label, ...opts }),
  datetime: (key, label, opts = {}) => ({ type: 'datetime', key, label, ...opts }),
  tags: (key, label, opts = {}) => ({ type: 'tags', key, label, ...opts }),
  upload: (key, label, opts = {}) => ({ type: 'upload', key, label, ...opts }),
};

const EVENT_CATEGORIES = [
  ['halqa', 'Halqa Sharif'],
  ['mehfil', 'Mehfil'],
  ['bayan', 'Bayan'],
  ['program', 'Program'],
  ['urs', 'Urs Mubarak'],
  ['other', 'Other'],
];
const ANNOUNCEMENT_KINDS = [
  ['important', 'Important notice'],
  ['event', 'Event'],
  ['notice', 'Notice'],
];
const LANGUAGES = [
  ['en', 'English'],
  ['ur', 'Urdu'],
  ['ur-Latn', 'Urdu (Roman)'],
  ['gu', 'Gujarati'],
  ['hi', 'Hindi'],
];
const BOOK_CATEGORIES = [
  ['Tasawwuf', 'Tasawwuf'],
  ['Malfuzat', 'Malfuzat'],
  ['History', 'History'],
  ['Kalam', 'Kalam'],
  ['Other', 'Other'],
];

function pairLabel(pairs, value) {
  const found = pairs.find(([v]) => v === value);
  return found ? found[1] : (value ?? '—');
}

const ENTITIES = {
  events: {
    label: 'Events',
    singular: 'Event',
    table: 'events',
    idField: 'id',
    orderBy: 'starts_at.desc',
    note: 'Programs — Halqa Sharif, mehfil, bayan and other activities. Speaker is free text; YouTube/web/download links are plain URL fields on the event itself. The cover image always shows on the event’s own details page; "Hide cover image on the event card" only affects the compact card in the list.',
    listColumns: [
      { key: 'published', label: 'Published', render: (v) => (v ? 'Yes' : 'Hidden') },
      { key: 'title', label: 'Title' },
      { key: 'category', label: 'Category', render: (v) => pairLabel(EVENT_CATEGORIES, v) },
      { key: 'starts_at', label: 'Starts', render: formatDT },
      { key: 'venue_city', label: 'City' },
    ],
    fields: [
      f.checkbox('published', 'Published (visible in the app)', {
        default: true,
        hint: 'Uncheck to save this event without showing it yet — check it again when you’re ready to announce it. Publishing an already-published event again does nothing extra; going from unpublished to published sends a "New program" push to everyone.',
      }),
      f.text('title', 'Title', { required: true, span2: true }),
      f.select('category', 'Category', EVENT_CATEGORIES, { default: 'other' }),
      f.text('speaker_details', 'Speaker details', {
        placeholder: 'e.g. Maulana Abdul Qadir — Muqarrir',
      }),
      f.text('venue_name', 'Venue name', { required: true }),
      f.text('venue_city', 'Venue city', { required: true }),
      f.text('venue_maps_url', 'Venue maps URL', { span2: true }),
      f.datetime('starts_at', 'Starts at', { required: true }),
      f.datetime('ends_at', 'Ends at'),
      f.textarea('description', 'Description', {
        span2: true,
        richText: true,
        hint: 'Use the toolbar to format — bold, color, size and all of it looks exactly the same in the app.',
      }),
      f.upload('cover_image_url', 'Cover image', {
        bucket: 'media',
        dir: 'events',
        accept: 'image/*',
        span2: true,
      }),
      f.text('youtube_link', 'YouTube link'),
      f.text('web_link', 'Web link'),
      f.text('download_link', 'Download link', { span2: true }),
      f.checkbox('cancelled', 'Cancelled'),
      f.checkbox('highlighted', 'Highlighted (bigger occasion — styling only, no badge)'),
      f.checkbox(
        'hide_cover_on_card',
        'Hide cover image on the event card (still shown on the event’s own details page)',
      ),
    ],
  },

  kalam: {
    label: 'Kalam',
    singular: 'Kalam',
    table: 'kalam',
    idField: 'id',
    orderBy: 'title.asc',
    note: 'Each Kalam can have one rendition per language (lyrics, a PDF, or both) — manage those from the edit screen once the Kalam itself is saved.',
    listColumns: [
      { key: 'published', label: 'Published', render: (v) => (v ? 'Yes' : 'Hidden') },
      { key: 'title', label: 'Title' },
      { key: 'author', label: 'Author' },
      { key: 'tags', label: 'Tags', render: (v) => (v && v.length ? v.join(', ') : '—') },
    ],
    fields: [
      f.checkbox('published', 'Published (visible in the app)', {
        // Unlike the single-screen forms below, a Kalam's renditions are only
        // addable *after* the row itself is saved — defaulting to unpublished
        // avoids a "New Kalam added" push going out before any lyrics/PDF exist.
        default: false,
        hint: 'Add at least one rendition first (Edit → Renditions, after saving), then check this — going from unpublished to published sends a "New Kalam added" push to everyone.',
      }),
      f.text('title', 'Title', { required: true, span2: true }),
      f.text('author', 'Author', { placeholder: 'Traditional' }),
      f.tags('tags', 'Tags', { span2: true, hint: 'Comma separated, e.g. salaam, naat' }),
    ],
  },

  shijra: {
    label: 'Shijra Sharif',
    singular: 'Shijra document',
    table: 'shijra_documents',
    idField: 'id',
    orderBy: 'language.asc',
    note: 'Read by the app when it is configured against Supabase (EXPO_PUBLIC_DATA_SOURCE=supabase). The bundled dummy build still always shows its own placeholder PDFs.',
    listColumns: [
      { key: 'published', label: 'Published', render: (v) => (v ? 'Yes' : 'Hidden') },
      { key: 'language', label: 'Language', render: (v) => pairLabel(LANGUAGES, v) },
      { key: 'title', label: 'Title' },
      { key: 'revision', label: 'Revision', render: (v) => v || '—' },
    ],
    fields: [
      f.checkbox('published', 'Published (visible in the app)', { default: true }),
      f.select('language', 'Language', LANGUAGES, { required: true }),
      f.text('title', 'Title', { required: true }),
      f.textarea('description', 'Description', { span2: true }),
      f.number('page_count', 'Page count'),
      f.upload('pdf_url', 'PDF', {
        bucket: 'shijra',
        dir: 'shijra',
        accept: 'application/pdf',
        required: true,
        span2: true,
      }),
      f.text('revision', 'Revision label', { placeholder: 'e.g. 2026 edition' }),
    ],
  },

  books: {
    label: 'Books',
    singular: 'Book',
    table: 'books',
    idField: 'id',
    orderBy: 'title.asc',
    listColumns: [
      { key: 'published', label: 'Published', render: (v) => (v ? 'Yes' : 'Hidden') },
      { key: 'title', label: 'Title' },
      { key: 'author', label: 'Author' },
      { key: 'category', label: 'Category' },
    ],
    fields: [
      f.checkbox('published', 'Published (visible in the app)', { default: true }),
      f.text('title', 'Title', { required: true, span2: true }),
      f.text('author', 'Author', { placeholder: 'Unknown' }),
      f.select('category', 'Category', BOOK_CATEGORIES, { default: 'Other' }),
      f.text('language', 'Language', { placeholder: 'e.g. Urdu' }),
      f.text('spine_label', 'Spine label', {
        placeholder: 'Short label shown on the bookshelf',
        hint: 'Optional — derived from the title automatically when left blank.',
      }),
      f.text('size_label', 'Size label', { placeholder: 'e.g. PDF · 12 MB' }),
      f.upload('cover_image_url', 'Cover image', {
        bucket: 'books',
        dir: 'covers',
        accept: 'image/*',
        span2: true,
      }),
      f.upload('pdf_url', 'PDF', {
        bucket: 'books',
        dir: 'pdfs',
        accept: 'application/pdf',
        span2: true,
      }),
      f.text('download_url', 'Download URL', {
        span2: true,
        hint: 'Optional — where "Download" points to (Drive/publisher). Leave blank if the PDF above is the only way to read this book; the Download button is hidden when this is empty.',
      }),
    ],
  },

  announcements: {
    label: 'Announcements',
    singular: 'Announcement',
    table: 'announcements',
    idField: 'id',
    orderBy: 'published_at.desc',
    listColumns: [
      { key: 'published', label: 'Published', render: (v) => (v ? 'Yes' : 'Hidden') },
      { key: 'kind', label: 'Kind', render: (v) => pairLabel(ANNOUNCEMENT_KINDS, v) },
      { key: 'title', label: 'Title' },
      { key: 'published_at', label: 'Published at', render: formatDT },
    ],
    fields: [
      f.checkbox('published', 'Published (visible in the app)', {
        default: true,
        hint: 'Going from unpublished to published sends a push to everyone.',
      }),
      f.select('kind', 'Kind', ANNOUNCEMENT_KINDS, { default: 'notice' }),
      f.datetime('published_at', 'Published at', { default: () => new Date().toISOString() }),
      f.text('title', 'Title', { required: true, span2: true }),
      f.textarea('summary', 'Summary (one-line teaser)', { span2: true }),
      f.textarea('body', 'Body', {
        span2: true,
        richText: true,
        hint: 'Use the toolbar to format — bold, color, size and all of it looks exactly the same in the app.',
      }),
      f.upload('image_url', 'Image', {
        bucket: 'media',
        dir: 'announcements',
        accept: 'image/*',
        span2: true,
      }),
      f.text('link_label', 'Link label'),
      f.text('link_url', 'Link URL'),
      f.dynamicSelect('related_event_id', 'Related event', { span2: true }),
    ],
  },
};

/* ---------------------------------------------------------------------------
 * Form field rendering
 * ------------------------------------------------------------------------ */

function hintHtml(field) {
  return field.hint ? `<span class="field-hint">${escHtml(field.hint)}</span>` : '';
}

/* ---------------------------------------------------------------------------
 * Rich text: a real WYSIWYG editor for free-form fields (event description,
 * announcement body) — bold/italic/underline/strikethrough, a text color and
 * font size picker, headings, bullet/numbered lists, links. What is typed
 * here is literally what the app renders: the field stores sanitised HTML,
 * and `src/lib/richHtml.ts` on the app side understands exactly the tag/style
 * vocabulary `RICH_TEXT_ALLOWED_TAGS`/`RICH_TEXT_ALLOWED_STYLE_PROPS` below
 * produce — the two files are two halves of one contract, so change them
 * together.
 *
 * The editor itself is a plain `contenteditable` div driven by the browser's
 * built-in `document.execCommand` — no editor library, keeping this page
 * dependency-free. `execCommand` is a legacy API with patchy edge-case
 * behaviour, but every command used here (bold, italic, underline,
 * strikeThrough, foreColor, formatBlock, insertUnorderedList,
 * insertOrderedList, justifyLeft/Center/Right, createLink, removeFormat) has
 * been supported identically by every evergreen browser for years — it is
 * only genuinely deprecated for the rich "input method" APIs this page does
 * not use.
 * ------------------------------------------------------------------------ */

const RICH_TEXT_ALLOWED_TAGS = new Set([
  'B',
  'STRONG',
  'I',
  'EM',
  'U',
  'S',
  'STRIKE',
  'DEL',
  'SPAN',
  'P',
  'DIV',
  'BR',
  'UL',
  'OL',
  'LI',
  'H2',
  'H3',
  'A',
  'BLOCKQUOTE',
]);
const RICH_TEXT_ALLOWED_STYLE_PROPS = new Set([
  'color',
  'background-color',
  'font-size',
  'font-weight',
  'font-style',
  'text-decoration',
  'text-decoration-line',
  'text-align',
]);
const RICH_TEXT_FONT_SIZES = [12, 14, 16, 18, 20, 24, 28, 32, 36];

/**
 * Allowlist-sanitises editor HTML before it is saved: keeps only the tags in
 * `RICH_TEXT_ALLOWED_TAGS`, unwrapping anything else (its own content
 * survives, just not the disallowed wrapper); keeps only `style` (filtered to
 * `RICH_TEXT_ALLOWED_STYLE_PROPS`) and, on `<a>`, an `http(s)`/`mailto` `href`
 * — every other attribute is dropped.
 *
 * Parses via `DOMParser` rather than assigning to a live element's
 * `innerHTML` — confirmed directly (not just assumed): setting `.innerHTML`
 * on a `<div>`, even one never attached to the document, still starts image
 * requests and fires their `onerror`/an `<svg onload>` immediately, because
 * the element is still part of the page's *active* document. A `DOMParser`
 * document is inert — nothing in it loads or executes — which is exactly
 * what parsing untrusted HTML for sanitising needs.
 */
function sanitizeRichHtml(html) {
  const container = new DOMParser().parseFromString(String(html || ''), 'text/html').body;

  // A static snapshot — `unwrapElement` below mutates the tree, but never in
  // a way that invalidates elements already captured in this array.
  const elements = Array.from(container.querySelectorAll('*'));
  for (const el of elements) {
    if (!RICH_TEXT_ALLOWED_TAGS.has(el.tagName)) {
      unwrapElement(el);
      continue;
    }
    for (const attr of Array.from(el.attributes)) {
      if (attr.name === 'style') {
        el.setAttribute('style', sanitizeStyleAttr(attr.value));
      } else if (attr.name === 'href' && el.tagName === 'A') {
        if (!/^(https?:|mailto:)/i.test(attr.value.trim())) el.removeAttribute('href');
      } else {
        el.removeAttribute(attr.name);
      }
    }
  }

  return container.innerHTML;
}

function unwrapElement(el) {
  const parent = el.parentNode;
  if (!parent) return;
  while (el.firstChild) parent.insertBefore(el.firstChild, el);
  parent.removeChild(el);
}

function sanitizeStyleAttr(styleValue) {
  return String(styleValue || '')
    .split(';')
    .map((decl) => decl.trim())
    .filter(Boolean)
    .filter((decl) => RICH_TEXT_ALLOWED_STYLE_PROPS.has(decl.split(':')[0].trim().toLowerCase()))
    .join('; ');
}

function richToolbarHtml(fieldKey) {
  const targetAttr = `data-target="f_${fieldKey}"`;
  return `<div class="rt-toolbar" data-toolbar-for="f_${fieldKey}">
    <button type="button" class="btn btn-secondary btn-sm" data-rt="bold" ${targetAttr} title="Bold"><b>B</b></button>
    <button type="button" class="btn btn-secondary btn-sm" data-rt="italic" ${targetAttr} title="Italic"><i>I</i></button>
    <button type="button" class="btn btn-secondary btn-sm" data-rt="underline" ${targetAttr} title="Underline"><u>U</u></button>
    <button type="button" class="btn btn-secondary btn-sm" data-rt="strike" ${targetAttr} title="Strikethrough"><s>S</s></button>
    <span class="rt-sep"></span>
    <select class="rt-size" ${targetAttr} title="Font size">
      <option value="">Size</option>
      ${RICH_TEXT_FONT_SIZES.map((px) => `<option value="${px}">${px}px</option>`).join('')}
    </select>
    <input type="color" class="rt-color" ${targetAttr} title="Text color" value="#5c1a28" />
    <span class="rt-sep"></span>
    <button type="button" class="btn btn-secondary btn-sm" data-rt="h2" ${targetAttr} title="Heading">H2</button>
    <button type="button" class="btn btn-secondary btn-sm" data-rt="h3" ${targetAttr} title="Subheading">H3</button>
    <button type="button" class="btn btn-secondary btn-sm" data-rt="paragraph" ${targetAttr} title="Normal text">¶</button>
    <span class="rt-sep"></span>
    <button type="button" class="btn btn-secondary btn-sm" data-rt="bullets" ${targetAttr} title="Bullet list">• List</button>
    <button type="button" class="btn btn-secondary btn-sm" data-rt="numbers" ${targetAttr} title="Numbered list">1. List</button>
    <button type="button" class="btn btn-secondary btn-sm" data-rt="align-left" ${targetAttr} title="Align left">⟵</button>
    <button type="button" class="btn btn-secondary btn-sm" data-rt="align-center" ${targetAttr} title="Align center">↔</button>
    <button type="button" class="btn btn-secondary btn-sm" data-rt="align-right" ${targetAttr} title="Align right">⟶</button>
    <span class="rt-sep"></span>
    <button type="button" class="btn btn-secondary btn-sm" data-rt="link" ${targetAttr} title="Insert link">🔗</button>
    <button type="button" class="btn btn-secondary btn-sm" data-rt="clear" ${targetAttr} title="Clear formatting">Clear</button>
  </div>`;
}

/** Applies a custom pixel font size to the selection — `execCommand('fontSize')` only
 * supports legacy sizes 1–7, so size 7 is used as a one-off marker and immediately
 * replaced with a real `<span style="font-size:...">`, a standard workaround. */
function applyFontSize(editorId, px) {
  const el = document.getElementById(editorId);
  if (!el) return;
  el.focus();
  // The size-7 marker trick below only works with `styleWithCSS` off — with it
  // on (left on by every other command here), `fontSize` instead emits a named
  // CSS keyword like `xxx-large` with no `<font>` tag and no relation to `px`.
  document.execCommand('styleWithCSS', false, false);
  document.execCommand('fontSize', false, '7');
  el.querySelectorAll('font[size="7"]').forEach((node) => {
    const span = document.createElement('span');
    span.style.fontSize = `${px}px`;
    while (node.firstChild) span.appendChild(node.firstChild);
    node.replaceWith(span);
  });
  document.execCommand('styleWithCSS', false, true);
  el.dispatchEvent(new Event('input', { bubbles: true }));
}

function runRichCommand(editorId, command) {
  const el = document.getElementById(editorId);
  if (!el) return;
  el.focus();
  document.execCommand('styleWithCSS', false, true);

  switch (command) {
    case 'bold':
    case 'italic':
    case 'underline':
      document.execCommand(command);
      break;
    case 'strike':
      document.execCommand('strikeThrough');
      break;
    case 'h2':
      document.execCommand('formatBlock', false, '<h2>');
      break;
    case 'h3':
      document.execCommand('formatBlock', false, '<h3>');
      break;
    case 'paragraph':
      document.execCommand('formatBlock', false, '<p>');
      break;
    case 'bullets':
      document.execCommand('insertUnorderedList');
      break;
    case 'numbers':
      document.execCommand('insertOrderedList');
      break;
    case 'align-left':
      document.execCommand('justifyLeft');
      break;
    case 'align-center':
      document.execCommand('justifyCenter');
      break;
    case 'align-right':
      document.execCommand('justifyRight');
      break;
    case 'link': {
      const url = (prompt('Link URL (https://... or mailto:...)') || '').trim();
      if (!url) break;
      if (!/^(https?:|mailto:)/i.test(url)) {
        alert('Links must start with https://, http:// or mailto:.');
        break;
      }
      document.execCommand('createLink', false, url);
      break;
    }
    case 'clear':
      document.execCommand('removeFormat');
      document.execCommand('formatBlock', false, '<p>');
      break;
    default:
      break;
  }
  el.dispatchEvent(new Event('input', { bubbles: true }));
}

/** Wires up every rich-text editor's toolbar in the open form. */
function wireRichEditors(fields) {
  const richFields = fields.filter((field) => field.richText);
  if (!richFields.length) return;

  // Buttons and inputs live outside the contenteditable div, so clicking one
  // would normally blur it and collapse the text selection first — losing
  // exactly what a command like "bold" needs to act on. `mousedown` fires
  // before that blur, so pre-empting it there keeps the selection intact.
  document
    .querySelectorAll('.rt-toolbar button, .rt-toolbar select, .rt-toolbar input')
    .forEach((el) => {
      el.addEventListener('mousedown', (e) => e.preventDefault());
    });

  document.querySelectorAll('[data-rt]').forEach((btn) => {
    btn.onclick = () => runRichCommand(btn.dataset.target, btn.dataset.rt);
  });
  document.querySelectorAll('.rt-size').forEach((select) => {
    select.onchange = () => {
      if (select.value) applyFontSize(select.dataset.target, Number(select.value));
      select.value = '';
    };
  });
  document.querySelectorAll('.rt-color').forEach((input) => {
    // `foreColor` needs the chosen value, unlike every other command — handled
    // directly here rather than threading a value through `runRichCommand`.
    input.oninput = () => {
      const el = document.getElementById(input.dataset.target);
      if (!el) return;
      el.focus();
      document.execCommand('styleWithCSS', false, true);
      document.execCommand('foreColor', false, input.value);
      el.dispatchEvent(new Event('input', { bubbles: true }));
    };
  });

  for (const field of richFields) {
    const el = document.getElementById(`f_${field.key}`);
    if (!el) continue;
    // Pasting rich content straight from an external page inserts it into
    // this *live* div before `sanitizeRichHtml` (which only runs on Save)
    // ever sees it — confirmed directly: an `<img onerror>` fires the instant
    // it is parsed into any element attached to the active document, this
    // one included, sanitised or not. Forcing paste down to plain text closes
    // that off entirely, and also keeps a pasted paragraph's formatting from
    // fighting with the toolbar's own.
    el.addEventListener('paste', (e) => {
      e.preventDefault();
      const text = (e.clipboardData || window.clipboardData).getData('text/plain');
      document.execCommand('insertText', false, text);
    });
  }
}

function renderField(field, value) {
  const req = field.required ? 'required' : '';
  const spanClass = field.span2 ? ' span-2' : '';

  if (field.type === 'id') {
    return `<div class="field${spanClass}">
      <label for="f_${field.key}">${escHtml(field.label)}</label>
      <input type="text" id="f_${field.key}" value="${escAttr(value || '')}" disabled />
      <span class="field-hint">System-generated. Cannot be changed after creation.</span>
    </div>`;
  }
  if (field.type === 'textarea' && field.richText) {
    // The editable div's `innerHTML` *is* the field's value — re-sanitised on
    // load too, so content saved before this editor existed (plain text, or
    // anything else) only ever shows as inert text, never as live markup.
    return `<div class="field${spanClass}">
      <label for="f_${field.key}">${escHtml(field.label)}</label>
      ${richToolbarHtml(field.key)}
      <div
        class="rt-editor"
        id="f_${field.key}"
        contenteditable="true"
        data-richtext="true"
      >${sanitizeRichHtml(value || '')}</div>
      ${hintHtml(field)}
    </div>`;
  }
  if (field.type === 'textarea') {
    return `<div class="field${spanClass}">
      <label for="f_${field.key}">${escHtml(field.label)}</label>
      <textarea id="f_${field.key}" ${req}>${escHtml(value || '')}</textarea>
      ${hintHtml(field)}
    </div>`;
  }
  if (field.type === 'checkbox') {
    return `<div class="field${spanClass}">
      <div class="field-checkbox">
        <input type="checkbox" id="f_${field.key}" ${value ? 'checked' : ''} />
        <label for="f_${field.key}">${escHtml(field.label)}</label>
      </div>
      ${hintHtml(field)}
    </div>`;
  }
  if (field.type === 'select') {
    const opts = field.options
      .map(
        ([v, label]) =>
          `<option value="${escAttr(v)}" ${v === value ? 'selected' : ''}>${escHtml(label)}</option>`,
      )
      .join('');
    return `<div class="field${spanClass}">
      <label for="f_${field.key}">${escHtml(field.label)}</label>
      <select id="f_${field.key}" ${req}>${opts}</select>
    </div>`;
  }
  if (field.type === 'dynamic-select') {
    return `<div class="field${spanClass}">
      <label for="f_${field.key}">${escHtml(field.label)}</label>
      <select id="f_${field.key}"><option value="">— None —</option></select>
    </div>`;
  }
  if (field.type === 'number') {
    return `<div class="field${spanClass}">
      <label for="f_${field.key}">${escHtml(field.label)}</label>
      <input type="number" id="f_${field.key}" value="${value == null ? '' : value}" ${req} />
    </div>`;
  }
  if (field.type === 'datetime') {
    return `<div class="field${spanClass}">
      <label for="f_${field.key}">${escHtml(field.label)}</label>
      <input type="datetime-local" id="f_${field.key}" value="${toLocalInputValue(value)}" ${req} />
      <span class="field-hint">Your device's local timezone.</span>
    </div>`;
  }
  if (field.type === 'tags') {
    return `<div class="field${spanClass}">
      <label for="f_${field.key}">${escHtml(field.label)}</label>
      <input type="text" id="f_${field.key}" value="${escAttr((value || []).join(', '))}" placeholder="comma, separated, tags" />
      ${hintHtml(field)}
    </div>`;
  }
  if (field.type === 'upload') {
    return `<div class="field span-2">
      <label for="f_${field.key}">${escHtml(field.label)}</label>
      <div class="upload-row">
        <input type="text" id="f_${field.key}" value="${escAttr(value || '')}" placeholder="Public URL — auto-filled after upload" ${field.required ? 'required' : ''} />
        <input type="file" id="file_${field.key}" accept="${field.accept || '*/*'}" />
      </div>
      <span class="upload-status" id="status_${field.key}"></span>
      <span class="field-hint">Choose a file to upload on Save, or paste a URL directly.</span>
    </div>`;
  }
  // text (default)
  return `<div class="field${spanClass}">
    <label for="f_${field.key}">${escHtml(field.label)}</label>
    <input type="text" id="f_${field.key}" value="${escAttr(value || '')}" ${req} placeholder="${escAttr(field.placeholder || '')}" />
    ${hintHtml(field)}
  </div>`;
}

function collectFieldValue(field) {
  const input = document.getElementById(`f_${field.key}`);
  if (field.type === 'textarea' && field.richText) {
    const html = sanitizeRichHtml(input.innerHTML);
    // An editor with only a placeholder `<br>` or empty paragraphs left behind
    // by execCommand should save as "nothing typed", not as empty markup.
    const isEmpty = !html.replace(/<[^>]*>/g, '').trim();
    return isEmpty ? null : html;
  }
  if (field.type === 'checkbox') return input.checked;
  if (field.type === 'number') return input.value === '' ? null : Number(input.value);
  if (field.type === 'tags') {
    return input.value
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }
  if (field.type === 'datetime') return input.value ? new Date(input.value).toISOString() : null;
  return input.value === '' ? null : input.value;
}

/* ---------------------------------------------------------------------------
 * List rendering
 * ------------------------------------------------------------------------ */

async function renderSection(entityKey) {
  if (entityKey === 'notifications') {
    renderNotificationsSection();
    return;
  }

  const entity = ENTITIES[entityKey];
  const content = document.getElementById('content');
  content.innerHTML = `
    <div class="section-header">
      <h2>${escHtml(entity.label)}</h2>
      <button class="btn btn-primary" id="btnNew" type="button">+ New ${escHtml(entity.singular)}</button>
    </div>
    ${entity.note ? `<p class="section-note">${escHtml(entity.note)}</p>` : ''}
    <div id="listWrap"><div class="loading-row">Loading…</div></div>
  `;
  document.getElementById('btnNew').onclick = () => openForm(entityKey, null);

  try {
    const rows = await restList(entity.table, `?order=${entity.orderBy}`);
    entity._cache = rows;
    renderTable(entityKey, rows);
  } catch (err) {
    document.getElementById('listWrap').innerHTML =
      `<p class="section-note">Failed to load: ${escHtml(err.message)}</p>`;
  }
}

function renderTable(entityKey, rows) {
  const entity = ENTITIES[entityKey];
  const wrap = document.getElementById('listWrap');
  const head = `<tr>${entity.listColumns.map((c) => `<th>${escHtml(c.label)}</th>`).join('')}<th></th></tr>`;

  if (!rows.length) {
    wrap.innerHTML = `<table class="data-table"><thead>${head}</thead>
      <tbody><tr class="empty-row"><td colspan="${entity.listColumns.length + 1}">No ${entity.label.toLowerCase()} yet.</td></tr></tbody></table>`;
    return;
  }

  const bodyRows = rows
    .map((row) => {
      const cells = entity.listColumns
        .map(
          (c) => `<td>${escHtml(c.render ? c.render(row[c.key], row) : (row[c.key] ?? '—'))}</td>`,
        )
        .join('');
      const idAttr = escAttr(String(row[entity.idField]));
      return `<tr>${cells}<td class="row-actions">
        <button class="btn btn-secondary btn-sm" data-action="edit" data-id="${idAttr}" type="button">Edit</button>
        <button class="btn btn-danger btn-sm" data-action="delete" data-id="${idAttr}" type="button">Delete</button>
      </td></tr>`;
    })
    .join('');

  wrap.innerHTML = `<table class="data-table"><thead>${head}</thead><tbody>${bodyRows}</tbody></table>`;

  wrap.querySelectorAll('[data-action="edit"]').forEach((btn) => {
    btn.onclick = () => {
      const row = entity._cache.find((r) => String(r[entity.idField]) === btn.dataset.id);
      if (row) openForm(entityKey, row);
    };
  });
  wrap.querySelectorAll('[data-action="delete"]').forEach((btn) => {
    btn.onclick = () => {
      const row = entity._cache.find((r) => String(r[entity.idField]) === btn.dataset.id);
      if (row) handleDelete(entityKey, row);
    };
  });
}

/* ---------------------------------------------------------------------------
 * Push Notification: a one-off custom send, not tied to any content row.
 *
 * Publishing an event/kalam/announcement already sends its own push (see the
 * `published` field on each entity above and docs/PUSH_NOTIFICATIONS.md) —
 * this is for everything else: a reminder to recite Shijra Sharif, a notice
 * about a change of plan, anything that isn't really "new content". It calls
 * the `push-custom` Edge Function directly, authenticating with the same
 * service_role key already used for every other request on this page (see
 * supabase/functions/push-custom). Sends immediately, to every device — no
 * draft, no scheduling, no audience targeting.
 * ------------------------------------------------------------------------ */

function renderNotificationsSection() {
  const content = document.getElementById('content');
  content.innerHTML = `
    <div class="section-header"><h2>Push Notification</h2></div>
    <p class="section-note">
      Sends immediately to every device that has the app installed and notification
      permission granted — not tied to any event, kalam or announcement. Use this for a
      one-off reminder, e.g. "Please recite Shijra Sharif this Friday." (Publishing an
      event, Kalam or announcement already sends its own push automatically — see the
      "Published" field on those forms.)
    </p>
    <form id="pushForm">
      <div class="field-grid">
        <div class="field span-2">
          <label for="pushTitle">Title</label>
          <input type="text" id="pushTitle" maxlength="120" required />
        </div>
        <div class="field span-2">
          <label for="pushBody">Message</label>
          <textarea id="pushBody" maxlength="500" required></textarea>
        </div>
        <div class="field span-2">
          <label for="pushHref">Link when tapped (optional)</label>
          <input type="text" id="pushHref" placeholder="e.g. /event/evt-..., /kalam/klm-..., /announcements/ann-..." />
          <span class="field-hint">Leave blank to just open the app.</span>
        </div>
      </div>
      <div class="modal-actions">
        <span class="field-hint" id="pushResult"></span>
        <div class="right">
          <button type="submit" class="btn btn-primary" id="pushSendBtn">Send to all devices</button>
        </div>
      </div>
    </form>
  `;
  document.getElementById('pushForm').addEventListener('submit', onPushFormSubmit);
}

async function onPushFormSubmit(evt) {
  evt.preventDefault();
  const title = document.getElementById('pushTitle').value.trim();
  const body = document.getElementById('pushBody').value.trim();
  const href = document.getElementById('pushHref').value.trim() || undefined;
  if (!title || !body) return;
  if (!confirm('Send this notification to every device right now? This cannot be undone.')) return;

  const btn = document.getElementById('pushSendBtn');
  const result = document.getElementById('pushResult');
  btn.disabled = true;
  btn.textContent = 'Sending…';
  try {
    const { url, key } = getConfig();
    const res = await fetch(`${url}/functions/v1/push-custom`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
      body: JSON.stringify({ title, body, href }),
    });
    let data = {};
    try {
      data = await res.json();
    } catch (_e) {
      /* body wasn't JSON — ignore, fall through to res.ok check below */
    }
    if (!res.ok) throw new Error(data.error || `${res.status} ${res.statusText}`);
    const count = data.sent ?? 0;
    toast(`Sent to ${count} device${count === 1 ? '' : 's'}.`);
    result.textContent = `Last sent to ${count} device${count === 1 ? '' : 's'}.`;
    evt.target.reset();
  } catch (err) {
    toast(err.message, true);
  } finally {
    btn.disabled = false;
    btn.textContent = 'Send to all devices';
  }
}

/* ---------------------------------------------------------------------------
 * Create / edit modal
 * ------------------------------------------------------------------------ */

function closeModal() {
  document.getElementById('modalRoot').innerHTML = '';
}

function openForm(entityKey, row) {
  const entity = ENTITIES[entityKey];
  const isCreate = !row;
  // The id is system-generated on create (see generateEntityId) — nothing to show
  // until it exists, so the field is only rendered when editing.
  const idField = { type: 'id', key: entity.idField, label: 'ID' };

  const fieldsHtml = [...(isCreate ? [] : [idField]), ...entity.fields]
    .map((field) => {
      const value = row
        ? row[field.key]
        : typeof field.default === 'function'
          ? field.default()
          : (field.default ?? null);
      return renderField(field, value);
    })
    .join('');

  const modalRoot = document.getElementById('modalRoot');
  modalRoot.innerHTML = `
    <div class="modal-backdrop" id="modalBackdrop">
      <div class="modal">
        <h3>${isCreate ? 'New' : 'Edit'} ${escHtml(entity.singular)}</h3>
        <p class="modal-sub">${escHtml(entity.table)}</p>
        <form id="entityForm">
          <div class="field-grid">${fieldsHtml}</div>
          ${entityKey === 'kalam' && !isCreate ? renditionsSectionHtml() : ''}
          <div class="modal-actions">
            <button type="button" class="btn btn-secondary" id="btnCancel">Cancel</button>
            <div class="right">
              ${!isCreate ? '<button type="button" class="btn btn-danger" id="btnDelete">Delete</button>' : ''}
              <button type="submit" class="btn btn-primary">Save</button>
            </div>
          </div>
        </form>
      </div>
    </div>`;

  document.getElementById('modalBackdrop').addEventListener('click', (e) => {
    if (e.target.id === 'modalBackdrop') closeModal();
  });
  document.getElementById('btnCancel').onclick = closeModal;
  const delBtn = document.getElementById('btnDelete');
  if (delBtn) delBtn.onclick = () => handleDelete(entityKey, row);
  document
    .getElementById('entityForm')
    .addEventListener('submit', (e) => onFormSubmit(e, entityKey, row));

  wireRichEditors(entity.fields);
  if (entityKey === 'announcements') void populateEventSelect(row);
  if (entityKey === 'kalam' && !isCreate) void loadRenditions(row);
}

async function onFormSubmit(evt, entityKey, existingRow) {
  evt.preventDefault();
  const entity = ENTITIES[entityKey];
  const isCreate = !existingRow;
  const submitBtn = evt.target.querySelector('button[type="submit"]');
  submitBtn.disabled = true;
  submitBtn.textContent = 'Saving…';

  try {
    // The id for a new row is generated once, up front, so it's stable across
    // both the upload paths below and the final payload.
    const idValue = isCreate ? generateEntityId(entityKey) : existingRow[entity.idField];

    // 1. Run any chosen file uploads first, filling their URL field.
    for (const field of entity.fields.filter((fld) => fld.type === 'upload')) {
      const fileInput = document.getElementById(`file_${field.key}`);
      const file = fileInput && fileInput.files[0];
      if (!file) continue;
      const status = document.getElementById(`status_${field.key}`);
      if (status) status.textContent = 'Uploading…';
      const path = `${field.dir ? `${field.dir}/` : ''}${idValue}-${safeFileName(file)}`;
      const publicUrl = await uploadFile(field.bucket, path, file);
      document.getElementById(`f_${field.key}`).value = publicUrl;
      if (status) status.textContent = 'Uploaded ✓';
    }

    // 2. Collect the row payload from every non-id field.
    const payload = {};
    for (const field of entity.fields) {
      payload[field.key] = collectFieldValue(field);
    }
    for (const field of entity.fields) {
      if (field.required && (payload[field.key] === null || payload[field.key] === '')) {
        throw new Error(`"${field.label}" is required.`);
      }
    }

    if (isCreate) {
      payload[entity.idField] = idValue;
      await restCreate(entity.table, payload);
      toast(`${entity.singular} created.`);
    } else {
      await restUpdate(entity.table, entity.idField, existingRow[entity.idField], payload);
      toast(`${entity.singular} updated.`);
    }
    closeModal();
    void renderSection(entityKey);
  } catch (err) {
    toast(err.message, true);
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Save';
  }
}

async function handleDelete(entityKey, row) {
  const entity = ENTITIES[entityKey];
  if (!confirm(`Delete this ${entity.singular.toLowerCase()}? This cannot be undone.`)) return;
  try {
    await restDelete(entity.table, entity.idField, row[entity.idField]);
    toast(`${entity.singular} deleted.`);
    closeModal();
    void renderSection(entityKey);
  } catch (err) {
    toast(err.message, true);
  }
}

/* ---------------------------------------------------------------------------
 * Announcements: related-event dropdown
 * ------------------------------------------------------------------------ */

async function populateEventSelect(row) {
  const select = document.getElementById('f_related_event_id');
  if (!select) return;
  try {
    const events = await restList('events', '?select=id,title&order=starts_at.desc');
    const current = row ? row.related_event_id : null;
    select.innerHTML =
      '<option value="">— None —</option>' +
      events
        .map(
          (e) =>
            `<option value="${escAttr(e.id)}" ${e.id === current ? 'selected' : ''}>${escHtml(e.title)} (${escHtml(e.id)})</option>`,
        )
        .join('');
  } catch (_err) {
    toast('Could not load events for the related-event dropdown.', true);
  }
}

/* ---------------------------------------------------------------------------
 * Kalam: renditions sub-editor
 * ------------------------------------------------------------------------ */

function renditionsSectionHtml() {
  return `
    <div class="field span-2" style="margin-top: 4px">
      <label>Renditions (one per language)</label>
      <div class="renditions-box" id="renditionsBox"><div class="loading-row">Loading…</div></div>
      <button type="button" class="btn btn-secondary btn-sm" id="btnAddRendition" style="margin-top: 8px">
        + Add rendition
      </button>
    </div>`;
}

function renditionRowHtml(r) {
  const kind = r.pdf_url ? 'PDF' : r.lyrics ? 'Lyrics' : '— empty —';
  return `<div class="rendition-row" data-rid="${escAttr(r.id)}">
    <span class="lang">${escHtml(pairLabel(LANGUAGES, r.language))}</span>
    <span class="meta">${escHtml(kind)}</span>
    <button type="button" class="btn-link" data-action="edit-rendition" data-rid="${escAttr(r.id)}">Edit</button>
    <button type="button" class="btn-link" data-action="delete-rendition" data-rid="${escAttr(r.id)}" style="color:#9b2c2c">Delete</button>
  </div>`;
}

async function loadRenditions(kalamRow) {
  const box = document.getElementById('renditionsBox');
  if (!box) return;
  try {
    const rows = await restList(
      'kalam_renditions',
      `?kalam_id=eq.${encodeURIComponent(kalamRow.id)}&order=language.asc`,
    );
    box.innerHTML = rows.length
      ? rows.map(renditionRowHtml).join('')
      : '<p class="field-hint">No renditions yet.</p>';
    box.querySelectorAll('[data-action="edit-rendition"]').forEach((btn) => {
      btn.onclick = () =>
        openRenditionEditor(
          kalamRow,
          rows.find((r) => String(r.id) === btn.dataset.rid),
        );
    });
    box.querySelectorAll('[data-action="delete-rendition"]').forEach((btn) => {
      btn.onclick = () => void deleteRendition(kalamRow, Number(btn.dataset.rid));
    });
  } catch (err) {
    box.innerHTML = `<p class="field-hint">Failed to load: ${escHtml(err.message)}</p>`;
  }
  const addBtn = document.getElementById('btnAddRendition');
  if (addBtn) addBtn.onclick = () => openRenditionEditor(kalamRow, null);
}

function openRenditionEditor(kalamRow, rendition) {
  const box = document.getElementById('renditionsBox');
  const langOptions = LANGUAGES.map(
    ([v, label]) =>
      `<option value="${v}" ${rendition && rendition.language === v ? 'selected' : ''}>${escHtml(label)}</option>`,
  ).join('');

  box.innerHTML = `
    <div class="field" style="margin-bottom: 8px">
      <label>Language</label>
      <select id="rendLang">${langOptions}</select>
    </div>
    <div class="field" style="margin-bottom: 8px">
      <label>Lyrics (leave blank to show the PDF only, no text toggle)</label>
      <textarea id="rendLyrics">${escHtml((rendition && rendition.lyrics) || '')}</textarea>
    </div>
    <div class="field" style="margin-bottom: 8px">
      <label>PDF</label>
      <div class="upload-row">
        <input type="text" id="rendPdfUrl" value="${escAttr((rendition && rendition.pdf_url) || '')}" placeholder="Public URL — auto-filled after upload" />
        <input type="file" id="rendPdfFile" accept="application/pdf" />
      </div>
      <span class="upload-status" id="rendUploadStatus"></span>
    </div>
    <div class="modal-actions">
      <button type="button" class="btn btn-secondary btn-sm" id="rendCancel">Cancel</button>
      <button type="button" class="btn btn-primary btn-sm" id="rendSave">Save rendition</button>
    </div>`;

  document.getElementById('rendCancel').onclick = () => void loadRenditions(kalamRow);
  document.getElementById('rendSave').onclick = async () => {
    const saveBtn = document.getElementById('rendSave');
    saveBtn.disabled = true;
    try {
      const file = document.getElementById('rendPdfFile').files[0];
      let pdfUrl = document.getElementById('rendPdfUrl').value.trim() || null;
      const language = document.getElementById('rendLang').value;
      if (file) {
        document.getElementById('rendUploadStatus').textContent = 'Uploading…';
        pdfUrl = await uploadFile(
          'kalam',
          `${kalamRow.id}-${language}-${safeFileName(file)}`,
          file,
        );
      }
      const lyrics = document.getElementById('rendLyrics').value.trim() || null;
      const payload = { kalam_id: kalamRow.id, language, lyrics, pdf_url: pdfUrl };

      if (rendition) {
        await restUpdate('kalam_renditions', 'id', rendition.id, payload);
      } else {
        await restCreate('kalam_renditions', payload);
      }
      toast('Rendition saved.');
      void loadRenditions(kalamRow);
    } catch (err) {
      toast(err.message, true);
    } finally {
      saveBtn.disabled = false;
    }
  };
}

async function deleteRendition(kalamRow, id) {
  if (!confirm('Delete this rendition?')) return;
  try {
    await restDelete('kalam_renditions', 'id', id);
    toast('Rendition deleted.');
    void loadRenditions(kalamRow);
  } catch (err) {
    toast(err.message, true);
  }
}

/* ---------------------------------------------------------------------------
 * Setup screen + boot
 * ------------------------------------------------------------------------ */

function updateConnStatus() {
  const { url } = getConfig();
  document.getElementById('connStatus').textContent = url
    ? `Connected: ${url.replace(/^https?:\/\//, '')}`
    : '';
}

function showSetup() {
  document.getElementById('setupScreen').hidden = false;
  document.getElementById('mainScreen').hidden = true;
  document.getElementById('btnChangeKey').hidden = true;
  const { url } = getConfig();
  if (url) document.getElementById('cfgUrl').value = url;
}

function showMain() {
  document.getElementById('setupScreen').hidden = true;
  document.getElementById('mainScreen').hidden = false;
  document.getElementById('btnChangeKey').hidden = false;
  updateConnStatus();
  void renderSection('events');
}

function boot() {
  document.getElementById('setupForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const url = document.getElementById('cfgUrl').value.trim();
    const key = document.getElementById('cfgKey').value.trim();
    if (!url || !key) return;
    setConfig(url, key);
    showMain();
  });

  document.getElementById('toggleKeyVisibility').addEventListener('click', () => {
    const input = document.getElementById('cfgKey');
    const btn = document.getElementById('toggleKeyVisibility');
    const showing = input.type === 'text';
    input.type = showing ? 'password' : 'text';
    btn.textContent = showing ? 'show' : 'hide';
  });

  document.getElementById('btnChangeKey').addEventListener('click', () => {
    if (!confirm('Disconnect and clear the saved key from this browser?')) return;
    clearConfig();
    showSetup();
  });

  document.querySelectorAll('.nav-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.nav-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      void renderSection(btn.dataset.section);
    });
  });

  const { url, key } = getConfig();
  if (url && key) showMain();
  else showSetup();
}

boot();

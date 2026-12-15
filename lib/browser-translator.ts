/**
 * Free English → Arabic machine translation in the admin's browser.
 *
 * Uses Chrome's built-in Translator API (desktop Chrome 138+): an on-device
 * Google translation model, no API key, no cost. The model (a one-off
 * download of a few tens of MB) is fetched the first time, which Chrome only
 * allows right after a click, so `getArabicTranslator()` must be called from
 * a click handler before any other `await`.
 *
 * The API translates plain text, so HTML is translated block by block and
 * put back into the same markup.
 */

type TranslatorInstance = {
  translate(text: string): Promise<string>;
  inputQuota?: number;
  measureInputUsage?(text: string): Promise<number>;
};
type TranslatorStatic = {
  availability(o: { sourceLanguage: string; targetLanguage: string }): Promise<string>;
  create(o: {
    sourceLanguage: string;
    targetLanguage: string;
    monitor?: (m: EventTarget) => void;
  }): Promise<TranslatorInstance>;
};
export type ArabicTranslator = TranslatorInstance;
export type FieldType = "text" | "textarea" | "html" | "tiptap" | "list";

const LANGS = { sourceLanguage: "en", targetLanguage: "ar" };

function api(): TranslatorStatic | null {
  if (typeof self === "undefined") return null;
  return ((self as unknown as { Translator?: TranslatorStatic }).Translator ?? null) as TranslatorStatic | null;
}

export function translatorSupported() {
  return api() !== null;
}

/** "available" | "downloadable" | "downloading" | "unavailable" | "unsupported" */
export async function translatorStatus(): Promise<string> {
  const T = api();
  if (!T) return "unsupported";
  try {
    // Some Chromium builds expose the API without a working engine and never answer.
    return await Promise.race([
      T.availability(LANGS),
      new Promise<string>((resolve) => setTimeout(() => resolve("unavailable"), 5000)),
    ]);
  } catch {
    return "unavailable";
  }
}

let shared: Promise<ArabicTranslator> | null = null;

/** Call straight from a click handler (before any other await) the first time. */
export function getArabicTranslator(onDownload?: (fraction: number) => void): Promise<ArabicTranslator> {
  const T = api();
  if (!T) return Promise.reject(new Error("This browser has no built-in translator. Use Google Chrome 138 or newer on a computer."));
  if (!shared) {
    shared = T.create({
      ...LANGS,
      monitor(m) {
        m.addEventListener("downloadprogress", (e) => onDownload?.((e as ProgressEvent).loaded));
      },
    }).catch((err) => {
      shared = null;
      throw err;
    });
  }
  return shared;
}

const LATIN = /[A-Za-z]/;
const MAX_CHUNK = 1500;

/** Split long text at sentence ends so each piece stays well under the input quota. */
function chunks(text: string): string[] {
  if (text.length <= MAX_CHUNK) return [text];
  const sentences = text.match(/[^.!?\n]+[.!?]*\s*|\n+/g) ?? [text];
  const out: string[] = [];
  let cur = "";
  for (const s of sentences) {
    if (cur && cur.length + s.length > MAX_CHUNK) {
      out.push(cur);
      cur = "";
    }
    cur += s;
  }
  if (cur) out.push(cur);
  return out;
}

/** Translate plain text, keeping its leading and trailing spaces. Text without letters is returned as is. */
export async function translateText(t: ArabicTranslator, text: string): Promise<string> {
  if (!text || !LATIN.test(text)) return text;
  const [, lead, body, trail] = text.match(/^(\s*)([\s\S]*?)(\s*)$/) ?? ["", "", text, ""];
  const parts: string[] = [];
  for (const piece of chunks(body)) {
    parts.push(LATIN.test(piece) ? (await t.translate(piece)).trim() : piece.trim());
  }
  return lead + parts.join(" ") + trail;
}

const BLOCKS = "p,li,h1,h2,h3,h4,h5,h6,td,th,blockquote,figcaption,dt,dd,caption,summary";

/**
 * Translate HTML without touching the markup:
 * - a block without links (a paragraph, list item, heading…) is translated as
 *   one sentence so word order comes out right; line breaks are kept, and so
 *   is bold on a whole block or on a leading label ("Engine:"), but bold or
 *   italics in the middle of a sentence are dropped;
 * - a block with links keeps them: each piece of text is translated on its own;
 * - image alt and title texts are translated too.
 */
export async function translateHtml(t: ArabicTranslator, html: string): Promise<string> {
  if (!html || !LATIN.test(html.replace(/<[^>]*>/g, ""))) return html;
  const doc = new DOMParser().parseFromString(`<!doctype html><body>${html}</body>`, "text/html");
  const body = doc.body;
  const done = new Set<Node>();

  const leaves = Array.from(body.querySelectorAll(BLOCKS)).filter((el) => !el.querySelector(BLOCKS));
  for (const el of leaves) {
    done.add(el);
    if (el.querySelector("a, img, iframe, video, table")) continue; // handled node by node below
    if (await keepLeadingEmphasis(t, el)) continue;
    const lines: string[] = [""];
    el.childNodes.forEach((n) => {
      if (n.nodeName === "BR") lines.push("");
      else lines[lines.length - 1] += n.textContent ?? "";
    });
    if (!lines.some((l) => LATIN.test(l))) continue;
    const translated: string[] = [];
    for (const line of lines) translated.push(await translateText(t, line.trim()));
    el.replaceChildren();
    translated.forEach((line, i) => {
      if (i) el.appendChild(doc.createElement("br"));
      el.appendChild(doc.createTextNode(line));
    });
  }

  // Remaining text: inside blocks with links, or outside any block.
  const walker = doc.createTreeWalker(body, NodeFilter.SHOW_TEXT);
  const texts: Text[] = [];
  for (let n = walker.nextNode(); n; n = walker.nextNode()) texts.push(n as Text);
  for (const node of texts) {
    const block = node.parentElement?.closest(BLOCKS);
    if (block && done.has(block) && !block.querySelector("a, img, iframe, video, table")) continue;
    if (node.parentElement?.closest("script, style, code, pre")) continue;
    if (LATIN.test(node.data)) node.data = await translateText(t, node.data);
  }

  for (const el of Array.from(body.querySelectorAll("[alt], [title]"))) {
    for (const attr of ["alt", "title"]) {
      const v = el.getAttribute(attr);
      if (v && LATIN.test(v)) el.setAttribute(attr, await translateText(t, v));
    }
  }
  return body.innerHTML;
}

const EMPHASIS = /^(STRONG|B|EM|I|U|SPAN|MARK)$/;

/**
 * Keep bold where it carries meaning: a block that is bold as a whole, or
 * that starts with a bold label ("<strong>Engine:</strong> 4.0L V8").
 */
async function keepLeadingEmphasis(t: ArabicTranslator, el: Element): Promise<boolean> {
  const nodes = Array.from(el.childNodes).filter((n) => !(n.nodeType === 3 && !(n.textContent ?? "").trim()));
  const first = nodes[0];
  if (!first || first.nodeType !== 1 || !EMPHASIS.test(first.nodeName) || (first as Element).children.length) return false;
  const rest = nodes.slice(1);
  if (rest.some((n) => n.nodeType === 1 && !(EMPHASIS.test(n.nodeName) && !(n as Element).children.length))) return false;
  first.textContent = await translateText(t, (first.textContent ?? "").trim());
  if (!rest.length) return true;
  const tail = rest.map((n) => n.textContent ?? "").join("").trim();
  rest.forEach((n) => n.parentNode?.removeChild(n));
  el.appendChild(el.ownerDocument.createTextNode(" " + (await translateText(t, tail))));
  return true;
}

/** Translate one field value of the given type (as used by Admin → Arabic translations). */
export async function translateField(t: ArabicTranslator, type: FieldType, en: unknown): Promise<unknown> {
  if (type === "list") {
    const list = Array.isArray(en) ? en : String(en ?? "").split("\n");
    const out: string[] = [];
    for (const item of list.map((s) => String(s).trim()).filter(Boolean)) out.push(await translateText(t, item));
    return out;
  }
  if (type === "html" || type === "tiptap") {
    // Editor JSON (a few older articles) is left for translating by hand.
    if (typeof en !== "string" || en.trim().startsWith("{")) return undefined;
    return translateHtml(t, en);
  }
  return translateText(t, String(en ?? ""));
}

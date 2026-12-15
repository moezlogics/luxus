import "server-only";
import { generateHTML } from "@tiptap/html/server";
import type { JSONContent } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import LinkExtension from "@tiptap/extension-link";
import TipTapImage from "@tiptap/extension-image";
import { Table } from "@tiptap/extension-table";
import TableRow from "@tiptap/extension-table-row";
import TableCell from "@tiptap/extension-table-cell";
import TableHeader from "@tiptap/extension-table-header";
import { mediaUrl, SITE_URL } from "@/lib/url";

const extensions = [
  StarterKit.configure({ link: false }),
  LinkExtension.configure({ openOnClick: false, autolink: false }),
  TipTapImage,
  Table,
  TableRow,
  TableHeader,
  TableCell,
];

function slugify(text: string) {
  return (
    text
      .toLowerCase()
      .replace(/<[^>]+>/g, "")
      .replace(/&[a-z]+;/g, "")
      .replace(/[^\p{L}\p{N}]+/gu, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "section"
  );
}

export type RichDoc = { html: string; headings: { id: string; text: string }[]; words: number };

/**
 * Render CMS content (Tiptap JSON or stored HTML) to clean, crawlable HTML:
 * removes empty links and paragraphs, makes images lazy and same-origin,
 * marks external links, and gives each h2 an id for the table of contents.
 */
export function renderRich(content: unknown): RichDoc {
  let html = "";
  try {
    if (typeof content === "string") html = content;
    else if (content && typeof content === "object") html = generateHTML(content as JSONContent, extensions);
  } catch {
    html = "";
  }

  html = html
    .replace(/<a\s+[^>]*?href=["']\s*(#)?\s*["'][^>]*>([\s\S]*?)<\/a>/gi, "$2")
    .replace(/<p>(\s|&nbsp;|<br\s*\/?>)*<\/p>/gi, "")
    .replace(/<img\s([^>]*?)src=["']([^"']+)["']([^>]*)>/gi, (_m, a, src, b) => {
      const rest = `${a}${b}`.replace(/\sloading=["'][^"']*["']/gi, "");
      return `<img ${rest.trim()} src="${mediaUrl(src)}" loading="lazy" decoding="async">`.replace(/\s+/g, " ");
    })
    .replace(/<a\s([^>]*?)href=["']([^"']+)["']([^>]*)>/gi, (_m, a, href: string, b) => {
      const attrs = `${a}${b}`.replace(/\s(target|rel)=["'][^"']*["']/gi, "").trim();
      const own = href.startsWith("/") || href.startsWith("#") || href.startsWith(SITE_URL) || /^https?:\/\/(www\.)?luxuscarrental\.com/i.test(href);
      const clean = href.replace(/^https?:\/\/(www\.)?luxuscarrental\.com/i, "") || "/";
      const target = own ? "" : ' target="_blank" rel="noopener"';
      return `<a ${attrs ? attrs + " " : ""}href="${own ? clean.replace(/^\/en(?=\/|$)/, "") || "/" : href}"${target}>`;
    })
    .trim();

  const headings: RichDoc["headings"] = [];
  const used = new Set<string>();
  html = html.replace(/<h2([^>]*)>([\s\S]*?)<\/h2>/gi, (_m, attrs: string, inner: string) => {
    const text = inner.replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").trim();
    if (!text) return "";
    let id = slugify(text);
    while (used.has(id)) id = `${id}-2`;
    used.add(id);
    headings.push({ id, text });
    return `<h2${attrs.replace(/\sid=["'][^"']*["']/i, "")} id="${id}">${inner}</h2>`;
  });

  const words = html.replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length;
  return { html, headings, words };
}

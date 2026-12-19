import fs from "node:fs";
import path from "node:path";
import sizeOf from "image-size";
import markdownIt from "markdown-it";
import Image from "@11ty/eleventy-img";
import { inline, plain, plainText, paragraphs, roman } from "./lib/text.js";

const SITE_URL = "https://www.thorellesurete.fr";

// "06 13 73 42 52" -> "+33613734252"
function telHref(phone) {
  const digits = String(phone || "").replace(/[^\d+]/g, "");
  return digits.startsWith("0") ? "+33" + digits.slice(1) : digits;
}

// Non-breaking spaces so a phone number never wraps across two lines
function nbsp(text) {
  return String(text || "").replace(/ /g, "&nbsp;");
}

function dateFr(date) {
  return new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Paris" }).format(new Date(date));
}

function dateIso(date) {
  const d = new Date(date);
  // Paris calendar day, as YYYY-MM-DD
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(d);
}

// French typography: non-breaking space before : ; ! ? and inside « »
function frenchSpaces(text) {
  return String(text || "")
    .replace(/ ([:;!?»])/g, "\u00a0$1")
    .replace(/« /g, "«\u00a0");
}

function stripHtml(html) {
  return String(html || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

function readingMinutes(html) {
  const words = stripHtml(html).split(" ").filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}

// Width/height of a local image, so the page does not jump while it loads
function imageSize(src) {
  try {
    const clean = decodeURI(String(src).split("?")[0]);
    if (!clean.startsWith("/")) return null;
    const { width, height } = sizeOf(fs.readFileSync(path.join("src", clean)));
    return { width, height };
  } catch {
    return null;
  }
}

export default function (eleventyConfig) {
  // Static files copied as they are
  for (const p of ["assets", "fonts", "admin", "styles.css", "favicon.ico", "apple-touch-icon.png", "robots.txt", "site.webmanifest"]) {
    eleventyConfig.addPassthroughCopy(`src/${p}`);
  }
  eleventyConfig.addWatchTarget("src/styles.css");
  eleventyConfig.ignores.add("src/admin/**");
  eleventyConfig.watchIgnores.add("src/assets/journal/**");

  eleventyConfig.addGlobalData("siteUrl", SITE_URL);

  eleventyConfig.addFilter("tel", telHref);
  eleventyConfig.addFilter("nbsp", nbsp);
  eleventyConfig.addFilter("dateFr", dateFr);
  eleventyConfig.addFilter("dateIso", dateIso);
  eleventyConfig.addFilter("stripHtml", stripHtml);
  eleventyConfig.addFilter("fr", frenchSpaces);
  eleventyConfig.addFilter("readingMinutes", readingMinutes);
  // Editor texts: cleaned up and made safe, *words* in gold italic
  const siteOf = (ctx) => {
    const site = (ctx && ctx.site) || JSON.parse(fs.readFileSync("src/_data/site.json", "utf8"));
    return { ...site, tel: telHref(site.telephone) };
  };
  eleventyConfig.addFilter("t", function (v) { return inline(v, siteOf(this.ctx)); });
  eleventyConfig.addFilter("plain", (v) => plain(v));
  eleventyConfig.addFilter("plainText", (v) => plainText(v));
  eleventyConfig.addFilter("paras", function (v) { return paragraphs(v, siteOf(this.ctx)); });
  eleventyConfig.addFilter("roman", (n, lower) => roman(n, lower));
  eleventyConfig.addFilter("num2", (n) => String(n).padStart(2, "0"));
  eleventyConfig.addFilter("json", (value) => JSON.stringify(value).replace(/</g, "\\u003c"));

  // Journal articles, newest first
  eleventyConfig.addCollection("articles", (api) =>
    api.getFilteredByGlob("src/journal/*.md")
      .filter((a) => !a.data.brouillon)
      .sort((a, b) => b.date - a.date)
  );

  // Markdown: an image alone on its line becomes a captioned photo, like the rest of the site
  const md = markdownIt({ html: true, typographer: false, breaks: false });
  {
    const defaultParagraphOpen = md.renderer.rules.paragraph_open;
    md.renderer.rules.paragraph_open = (tokens, idx, options, env, self) => {
      const inline = tokens[idx + 1];
      if (inline && inline.children && inline.children.length === 1 && inline.children[0].type === "image") {
        const img = inline.children[0];
        const src = img.attrGet("src");
        const alt = img.children ? img.children.map((c) => c.content).join("") : img.content;
        const caption = img.attrGet("title");
        const dims = imageSize(src);
        const size = dims ? ` width="${dims.width}" height="${dims.height}"` : "";
        const esc = (s) => md.utils.escapeHtml(s || "");
        inline.children = [];
        tokens[idx + 2].hidden = true;
        return `<figure class="photo">\n          <img src="${esc(src)}" alt="${esc(alt)}"${size} loading="lazy" decoding="async">` +
          (caption ? `\n          <figcaption>${esc(caption)}</figcaption>` : "") + `\n        </figure>\n`;
      }
      return defaultParagraphOpen ? defaultParagraphOpen(tokens, idx, options, env, self) : self.renderToken(tokens, idx, options);
    };
    const defaultParagraphClose = md.renderer.rules.paragraph_close;
    md.renderer.rules.paragraph_close = (tokens, idx, options, env, self) => {
      if (tokens[idx].hidden) return "";
      return defaultParagraphClose ? defaultParagraphClose(tokens, idx, options, env, self) : self.renderToken(tokens, idx, options);
    };
  }
  eleventyConfig.setLibrary("md", md);

  // A one-paragraph quote keeps the site's original markup: <blockquote>text</blockquote>
  eleventyConfig.addTransform("blockquote", function (html) {
    if (!(this.page.outputPath || "").endsWith(".html")) return html;
    return html.replace(/<blockquote>\n<p>((?:(?!<\/p>)[\s\S])*)<\/p>\n<\/blockquote>/g, "<blockquote>$1</blockquote>");
  });
  // Photos added from the editor (src/assets/journal/) are resized at build time:
  // whatever size Manu uploads, visitors get a light WebP at the right width.
  eleventyConfig.addTransform("journal-photos", async function (html) {
    if (!(this.page.outputPath || "").endsWith(".html")) return html;
    const re = /<img src="(\/assets\/journal\/[^"]+)"([^>]*)>/g;
    const found = [...html.matchAll(re)];
    if (!found.length) return html;
    const out = new Map();
    for (const [, src] of found) {
      if (out.has(src)) continue;
      try {
        const file = path.join("src", decodeURI(src.split("?")[0]));
        // Shown at most 460px wide: 480 for normal screens, 960 for sharp ones.
        // eleventy-img never enlarges: a smaller photo is kept at its own size.
        const meta = await Image(file, {
          widths: [480, 960],
          formats: ["webp"],
          outputDir: "_site/img/journal/",
          urlPath: "/img/journal/",
          sharpWebpOptions: { quality: 80 },
        });
        const sizes = meta.webp;
        const big = sizes[sizes.length - 1];
        out.set(src, {
          src: sizes[0].url,
          srcset: sizes.map((s) => `${s.url} ${s.width}w`).join(", "),
          width: big.width,
          height: big.height,
        });
      } catch (e) {
        console.warn(`[journal-photos] ${src}: ${e.message}`);
      }
    }
    return html.replace(re, (whole, src, rest) => {
      const r = out.get(src);
      if (!r) return whole;
      const attrs = rest.replace(/\s(width|height)="\d+"/g, "");
      return `<img src="${r.src}" srcset="${r.srcset}" sizes="(min-width: 520px) 460px, 100vw" width="${r.width}" height="${r.height}"${attrs}>`;
    });
  });
  eleventyConfig.addFilter("markdown", (text) => md.render(String(text || "")));

  return {
    dir: { input: "src", output: "_site", includes: "_includes", data: "_data" },
    templateFormats: ["html", "njk", "md"],
    htmlTemplateEngine: "njk",
    markdownTemplateEngine: false,
  };
}

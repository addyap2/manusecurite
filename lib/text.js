// Turns what the owner types in the editor into safe, tidy HTML.
// Whatever is typed, the page cannot break: HTML is escaped, stray
// spaces and French punctuation spacing are corrected automatically.

const NBSP = "\u00a0";

// Plain-text cleanup shared by every field
export function tidy(input) {
  let s = String(input ?? "");
  s = s.normalize("NFC")
    .replace(/[\u200b-\u200d\ufeff]/g, "")      // invisible characters pasted from Word or websites
    .replace(/<\/?[a-z][^>]*>/gi, "")            // HTML pasted from a website or e-mail
    .replace(/&(nbsp|amp|lt|gt|quot|#39|apos);/g, (_, e) => ({ nbsp: " ", amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'", apos: "'" })[e])
    .replace(/\r\n?/g, "\n")
    .replace(/[ \t\u00a0\u202f]+/g, " ")         // repeated or odd spaces → one space
    .replace(/ *\n */g, "\n")
    .trim()
    .replace(/ +([,.)])/g, "$1")                 // "mot ," → "mot,"
    .replace(/([(]) +/g, "$1")                   // "( mot" → "(mot"
    .replace(/([,;:!?])(?=[A-Za-zÀ-ÿ«])/g, "$1 ") // "mot,mot" → "mot, mot"
    .replace(/\.{3}/g, "…")
    .replace(/ ?([;:!?»])(?=\s|$|[»)*,.])/g, NBSP + "$1") // French: non-breaking space before ; : ! ? »
    .replace(/« ?/g, "«" + NBSP);
  return s;
}

function escapeHtml(s) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

// Page titles and descriptions (escaped later by the page head): tidy, no emphasis marks
export function plainText(input) {
  return tidy(input).replace(/\*/g, "").replace(/\n+/g, " ").replace(/ {2,}/g, " ");
}

// Photo descriptions and other attributes: same, escaped
export function plain(input) {
  return escapeHtml(plainText(input));
}

// One line of text: *words* become the gold italic used across the site
export function inline(input, site = {}) {
  let s = escapeHtml(tidy(input).replace(/\n+/g, " "));
  s = s.replace(/\*([^*]+?)\*/g, (_, w) => `<em>${w.trim()}</em>`).replace(/ ?\* ?/g, " ").replace(/ {2,}/g, " ").trim(); // a lone * is dropped
  if (site.email) s = s.replace(/\[e-?mail\]/gi, `<a href="mailto:${escapeHtml(site.email)}">${escapeHtml(site.email)}</a>`);
  if (site.telephone) s = s.replace(/\[t[ée]l[ée]phone\]/gi, `<a href="tel:${site.tel}">${escapeHtml(site.telephone).replace(/ /g, "&nbsp;")}</a>`);
  return s;
}

// Several paragraphs, separated by an empty line
export function paragraphs(input, site = {}) {
  return tidy(input).split(/\n{2,}/).filter(Boolean).map((p) => `<p>${inline(p, site)}</p>`).join("\n        ");
}

const ROMAN = [[10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]];
export function roman(n, lower = false) {
  let out = "";
  for (const [v, r] of ROMAN) while (n >= v) { out += r; n -= v; }
  return lower ? out.toLowerCase() : out;
}

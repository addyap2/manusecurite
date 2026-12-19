// French labels for the photo block in the article editor
// (Decap's built-in image block is labelled in English).
(function () {
  var pattern = /^!\[([^\]]*)\]\((.*?)(\s"([^"]*)")?\)/;
  var esc = function (s) { return String(s || "").replace(/"/g, "&quot;"); };
  window.CMS.registerEditorComponent({
    id: "image",
    label: "Photo",
    fields: [
      { label: "Photo", name: "image", widget: "image", media_library: { allow_multiple: false } },
      { label: "Description de la photo (lue par Google et les personnes malvoyantes)", name: "alt", widget: "string" },
      { label: "Légende sous la photo (facultative)", name: "title", widget: "string", required: false }
    ],
    pattern: pattern,
    fromBlock: function (m) { return { image: m[2], alt: m[1], title: m[4] }; },
    toBlock: function (d) {
      var title = d.title ? ' "' + String(d.title).replace(/"/g, "'") + '"' : "";
      return "![" + (d.alt || "").replace(/[\[\]]/g, "") + "](" + (d.image || "") + title + ")";
    },
    toPreview: function (d, getAsset) {
      var src = d.image ? getAsset(d.image) : "";
      return '<figure class="photo"><img src="' + esc(src) + '" alt="' + esc(d.alt) + '">' +
        (d.title ? '<figcaption>' + esc(d.title).replace(/</g, "&lt;") + '</figcaption>' : '') + '</figure>';
    }
  });
})();

// Live preview of an article, beside the editor, in the site's own look.
// Mirrors src/_includes/article.njk; updates as the owner types.
(function () {
  var CMS = window.CMS, h = window.h, createClass = window.createClass;

  CMS.registerPreviewStyle("/styles.css");
  CMS.registerPreviewStyle(
    "body{min-height:100vh}" +
    ".page-hero.compact{min-height:auto;padding-top:clamp(5rem,12vh,8rem)}" +
    ".preview-empty{opacity:.45;font-style:italic}",
    { raw: true }
  );

  var dateFr = function (value) {
    if (!value) return "";
    var d = new Date(value);
    if (isNaN(d)) return "";
    return new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Paris" }).format(d);
  };
  var minutes = function (text) {
    var words = String(text || "").replace(/!\[[^\]]*\]\([^)]*\)/g, " ").replace(/\]\([^)]*\)/g, " ").replace(/[#*>\[\]()!_`]/g, " ").split(/\s+/).filter(Boolean).length;
    return Math.max(1, Math.ceil(words / 200));
  };

  var ArticlePreview = createClass({
    render: function () {
      var entry = this.props.entry;
      var get = function (k) { return entry.getIn(["data", k]); };
      var title = get("title"), category = get("category") || "", standfirst = get("standfirst");
      var body = get("body") || "";
      return h("main", { id: "contenu" },
        h("section", { className: "page-hero compact article-hero", style: { "--beam-rot": "-24deg", "--beam-x": "7%" } },
          h("nav", { className: "crumbs" },
            h("a", null, "Accueil"), " ", h("span", null, "/"), " ", h("a", null, "Journal"), " ", h("span", null, "/"), " ", h("span", null, category)),
          h("h1", { className: "page-title" + (title ? "" : " preview-empty") }, title || "Titre de l'article"),
          h("p", { className: "article-meta" },
            h("b", null, category), h("span", null, dateFr(get("date"))), h("span", null, minutes(body) + " min de lecture"), h("span", null, "Cabinet Thorelle Conseils"))),
        h("section", { className: "page-section" },
          h("article", { className: "prose" },
            standfirst ? h("p", { className: "standfirst" }, standfirst) : null,
            this.props.widgetFor("body"),
            h("p", { className: "note" }, "Chaque situation est particulière. Pour un conseil adapté à la vôtre, ", h("a", null, "parlons-en"), "."))));
    }
  });

  CMS.registerPreviewTemplate("journal", ArticlePreview);
})();

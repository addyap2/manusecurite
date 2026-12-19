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
      return '<img src="' + esc(src) + '" alt="' + esc(d.alt) + '">';
    }
  });
})();

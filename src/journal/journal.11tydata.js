const SITE_URL = "https://www.thorellesurete.fr";
const publisher = {
  "@type": "Organization",
  name: "Cabinet Thorelle Conseils",
  logo: { "@type": "ImageObject", url: `${SITE_URL}/assets/crest.png` },
};
const isoDay = (d) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date(d));

export default {
  layout: "article.njk",
  // Articles marked "brouillon" (draft) in the editor are not published
  permalink: (data) => (data.brouillon ? false : `/journal/${data.page.fileSlug}/`),
  eleventyComputed: {
    pageTitle: (data) => `${data.seo_title || data.title} — Cabinet Thorelle`,
    jsonld: (data) => {
      const url = `${SITE_URL}${data.page.url}`;
      return [
        {
          "@context": "https://schema.org",
          "@type": "Article",
          headline: data.title,
          description: data.description,
          datePublished: isoDay(data.page.date),
          inLanguage: "fr-FR",
          author: { "@type": "Organization", name: "Cabinet Thorelle Conseils" },
          publisher,
          mainEntityOfPage: url,
        },
        {
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Accueil", item: `${SITE_URL}/` },
            { "@type": "ListItem", position: 2, name: "Journal", item: `${SITE_URL}/journal/` },
            { "@type": "ListItem", position: 3, name: data.title, item: url },
          ],
        },
      ];
    },
  },
};

import sanitizeHtml from "sanitize-html";

const ALIGN = { "text-align": [/^(left|center|right|justify)$/] };

/** Le contenu vient de l'éditeur riche (HTML) ou d'un simple champ texte. */
export function renderArticleHtml(content: string): string {
  const html = /<[a-z][^>]*>/i.test(content)
    ? content
    : content
        .split(/\n{2,}/)
        .map((p) => `<p>${sanitizeHtml(p, { allowedTags: [], allowedAttributes: {} }).replace(/\n/g, "<br />")}</p>`)
        .join("");

  return sanitizeHtml(html, {
    allowedTags: [
      "p", "div", "br", "h2", "h3", "h4", "strong", "b", "em", "i", "u", "s", "strike",
      "ul", "ol", "li", "blockquote", "a", "img", "table", "thead", "tbody", "tr", "th", "td",
    ],
    allowedAttributes: {
      a: ["href", "rel"],
      img: ["src", "alt"],
      p: ["style"], div: ["style"], h2: ["style"], h3: ["style"], h4: ["style"], li: ["style"], td: ["style"],
    },
    allowedStyles: { "*": ALIGN },
    allowedSchemes: ["http", "https", "mailto", "tel"],
    allowedSchemesByTag: { img: ["http", "https"] },
    allowProtocolRelative: false,
    transformTags: {
      h1: "h2",
      a: sanitizeHtml.simpleTransform("a", { rel: "nofollow noopener noreferrer" }),
    },
  });
}

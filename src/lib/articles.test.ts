import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  articleSectionSchema, featuredCount, newsHref, parsePage, publishedArticlesWhere,
  readableArticlesWhere, sectionFromSlug, sectionSingular,
} from "./articles";
import { renderArticleHtml } from "./article-html";

describe("droits de lecture des articles", () => {
  it("limite un visiteur aux articles publiés et publics", () => {
    const expected = { published: true, visibility: { in: ["public"] } };
    assert.deepEqual(readableArticlesWhere(null), expected);
    assert.deepEqual(publishedArticlesWhere(null), expected);
  });
  it("donne à un membre ses propres articles et ceux réservés aux membres", () => {
    assert.deepEqual(readableArticlesWhere({ profileId: "p1", isAdmin: false }), {
      OR: [{ authorProfileId: "p1" }, { published: true, visibility: { in: ["public", "membres"] } }],
    });
  });
  it("cache les articles privés d'autrui même à un administrateur", () => {
    assert.deepEqual(readableArticlesWhere({ profileId: "p1", isAdmin: true }), {
      OR: [{ authorProfileId: "p1" }, { visibility: { not: "prive" } }],
    });
  });
});

describe("rubriques et pagination", () => {
  it("résout les rubriques et rejette les inconnues", () => {
    assert.equal(sectionFromSlug("vie-associative")?.value, "vie_associative");
    assert.equal(sectionFromSlug("inconnue"), null);
    assert.equal(sectionSingular("formations"), "Formation");
    assert.equal(articleSectionSchema.safeParse("autre").success, false);
  });
  it("adapte le carrousel au nombre d'articles", () => {
    assert.deepEqual([0, 1, 4, 6, 7, 9, 50].map(featuredCount), [1, 1, 1, 1, 2, 4, 4]);
  });
  it("borne le numéro de page", () => {
    assert.deepEqual([undefined, "abc", "-2", "1.5", "2", "99"].map((v) => parsePage(v, 3)), [1, 1, 1, 1, 2, 3]);
    assert.equal(parsePage("4", 0), 1);
  });
  it("construit des liens propres", () => {
    assert.equal(newsHref(null), "/actualites");
    assert.equal(newsHref("projets", 2), "/actualites?rubrique=projets&page=2");
  });
});

describe("renderArticleHtml", () => {
  it("retire scripts, gestionnaires et liens dangereux", () => {
    const html = renderArticleHtml(
      `<p onclick="x()">Bonjour</p><script>alert(1)</script><img src="javascript:x" onerror="x()"><a href="javascript:x">lien</a><iframe src="https://x.fr"></iframe>`
    );
    assert.doesNotMatch(html, /script|onclick|onerror|iframe/i);
    assert.match(html, /<p>Bonjour<\/p>/);
  });
  it("conserve la mise en forme et l'alignement de l'éditeur", () => {
    const html = renderArticleHtml(`<h1>Titre</h1><p style="text-align: center; position: fixed">Texte</p>`);
    assert.match(html, /<h2>Titre<\/h2>/);
    assert.match(html, /style="text-align:center"/);
  });
  it("met en paragraphes un texte brut", () => {
    assert.equal(renderArticleHtml("Un\nDeux\n\nA < B"), "<p>Un<br />Deux</p><p>A &lt; B</p>");
  });
});

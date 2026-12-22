import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "fs";
import path from "path";
import { FAQ_ITEMS } from "../content/faq";
import {
  FAQ_CATEGORIES, answerText, countByCategory, faqJsonLd, isFaqCategory, normalize, paragraphs, parseAnswer, searchFaq,
} from "./faq";

describe("contenu de la FAQ", () => {
  it("a des identifiants uniques utilisables comme ancres", () => {
    const ids = FAQ_ITEMS.map((i) => i.id);
    assert.equal(new Set(ids).size, ids.length);
    for (const id of ids) assert.match(id, /^[a-z0-9-]+$/);
  });
  it("respecte la répartition de la maquette (24 questions)", () => {
    assert.equal(FAQ_ITEMS.length, 24);
    assert.deepEqual(countByCategory(FAQ_ITEMS), { adhesion: 5, participation: 4, cotisations: 4, projets: 4, evenements: 3, plateforme: 4 });
  });
  it("ne pointe que vers des pages qui existent", () => {
    const routes = new Set<string>();
    for (const item of FAQ_ITEMS) {
      for (const p of paragraphs(item.answer)) {
        for (const part of parseAnswer(p)) if (part.type === "link") routes.add(part.href.split(/[?#]/)[0]);
      }
    }
    for (const route of routes) {
      const page = path.join(process.cwd(), "app", route, "page.tsx");
      const grouped = path.join(process.cwd(), "app", route, "(liste)", "page.tsx");
      assert.ok(existsSync(page) || existsSync(grouped) || route === "/", `lien cassé : ${route}`);
    }
  });
});

describe("recherche", () => {
  it("ignore accents et casse", () => {
    assert.equal(normalize("Adhésion ÉVÉNEMENT"), "adhesion evenement");
    assert.ok(searchFaq(FAQ_ITEMS, "adhesion").length > 0);
    assert.deepEqual(searchFaq(FAQ_ITEMS, "ADHÉSION").map((i) => i.id), searchFaq(FAQ_ITEMS, "adhesion").map((i) => i.id));
  });
  it("exige tous les mots et filtre par catégorie", () => {
    const r = searchFaq(FAQ_ITEMS, "reçu fiscal");
    assert.ok(r.some((i) => i.id === "recu-fiscal"));
    assert.ok(r.every((i) => /recu/.test(normalize(i.question + answerText(i.answer)))));
    assert.ok(searchFaq(FAQ_ITEMS, "", "evenements").every((i) => i.category === "evenements"));
    assert.equal(searchFaq(FAQ_ITEMS, "zzzzinexistant").length, 0);
  });
  it("conserve l'ordre et renvoie tout sans requête", () => {
    assert.deepEqual(searchFaq(FAQ_ITEMS, "  "), FAQ_ITEMS);
  });
  it("valide les catégories", () => {
    assert.equal(isFaqCategory("adhesion"), true);
    assert.equal(isFaqCategory("hack"), false);
    assert.equal(FAQ_CATEGORIES.length, 6);
  });
});

describe("liens et données structurées", () => {
  it("ne transforme en lien que les chemins internes", () => {
    assert.deepEqual(parseAnswer("Voir [ici](/don) ou [là](//evil.com)."), [
      { type: "text", value: "Voir " },
      { type: "link", label: "ici", href: "/don" },
      { type: "text", value: " ou " },
      { type: "text", value: "là" },
      { type: "text", value: "." },
    ]);
    assert.equal(parseAnswer("[x](https://evil.com)")[0].type, "text");
  });
  it("produit un JSON-LD sans balise fermante injectable", () => {
    const json = faqJsonLd([{ id: "x", category: "adhesion", icon: "users", question: "</script><b>", answer: "[a](/b)" }]);
    assert.ok(!json.includes("</script>"));
    const parsed = JSON.parse(json);
    assert.equal(parsed.mainEntity[0].name, "</script><b>");
    assert.equal(parsed.mainEntity[0].acceptedAnswer.text, "a");
  });
});

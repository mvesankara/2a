import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  createDirectConversationSchema,
  createMessageSchema,
  isConversationParticipant,
  conversationDisplayName,
} from "./messaging";

describe("createDirectConversationSchema", () => {
  it("accepte un profileId valide", () => {
    const parsed = createDirectConversationSchema.safeParse({ profileId: "prof-123" });
    assert.equal(parsed.success, true);
  });

  it("rejette un profileId vide", () => {
    const parsed = createDirectConversationSchema.safeParse({ profileId: "" });
    assert.equal(parsed.success, false);
  });

  it("rejette l'absence de profileId", () => {
    const parsed = createDirectConversationSchema.safeParse({});
    assert.equal(parsed.success, false);
  });
});

describe("createMessageSchema", () => {
  it("accepte un contenu valide", () => {
    const parsed = createMessageSchema.safeParse({ content: "Bonjour !" });
    assert.equal(parsed.success, true);
  });

  it("rejette un contenu vide", () => {
    const parsed = createMessageSchema.safeParse({ content: "" });
    assert.equal(parsed.success, false);
  });

  it("rejette un contenu composé uniquement d'espaces", () => {
    const parsed = createMessageSchema.safeParse({ content: "   " });
    assert.equal(parsed.success, false);
  });

  it("rejette un contenu de plus de 4000 caractères", () => {
    const parsed = createMessageSchema.safeParse({ content: "a".repeat(4001) });
    assert.equal(parsed.success, false);
  });
});

describe("isConversationParticipant", () => {
  it("retourne true si le profil participe", () => {
    assert.equal(isConversationParticipant([{ profileId: "a" }, { profileId: "b" }], "b"), true);
  });

  it("retourne false si le profil ne participe pas (contrôle d'accès)", () => {
    assert.equal(isConversationParticipant([{ profileId: "a" }], "intrus"), false);
  });

  it("retourne false pour une liste vide", () => {
    assert.equal(isConversationParticipant([], "a"), false);
  });
});

describe("conversationDisplayName", () => {
  it("utilise le titre pour une conversation de projet si défini", () => {
    const name = conversationDisplayName({
      conversation: { type: "project", title: "Équipe formation", project: { name: "Projet X" } },
      otherParticipants: [],
    });
    assert.equal(name, "Équipe formation");
  });

  it("retombe sur le nom du projet si pas de titre", () => {
    const name = conversationDisplayName({
      conversation: { type: "project", title: null, project: { name: "Projet X" } },
      otherParticipants: [],
    });
    assert.equal(name, "Projet X");
  });

  it("utilise le nom de l'autre participant pour une conversation directe", () => {
    const name = conversationDisplayName({
      conversation: { type: "direct", title: null, project: null },
      otherParticipants: [{ firstName: "Jean", lastName: "Dupont" }],
    });
    assert.equal(name, "Jean Dupont");
  });

  it("retombe sur 'Conversation' si aucun autre participant", () => {
    const name = conversationDisplayName({
      conversation: { type: "direct", title: null, project: null },
      otherParticipants: [],
    });
    assert.equal(name, "Conversation");
  });
});

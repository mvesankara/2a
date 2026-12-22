import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { clientIp, contactFieldErrors, contactSchema, isContactSubject, subjectLabel } from "./contact";

const valid = {
  subject: "partenariat", name: "Awa Diallo", email: " Awa@Exemple.FR ",
  message: "Bonjour, nous souhaitons proposer un partenariat.", consent: true,
};

describe("contactSchema", () => {
  it("accepte un message complet et normalise l'e-mail", () => {
    const parsed = contactSchema.parse(valid);
    assert.equal(parsed.email, "awa@exemple.fr");
  });
  it("signale chaque champ requis manquant", () => {
    const result = contactSchema.safeParse({ subject: "", name: " ", email: "x", message: "court", consent: false });
    assert.equal(result.success, false);
    if (!result.success) {
      assert.deepEqual(Object.keys(contactFieldErrors(result.error)).sort(), ["consent", "email", "message", "name", "subject"]);
    }
  });
  it("refuse un message trop long", () => {
    assert.equal(contactSchema.safeParse({ ...valid, message: "a".repeat(1001) }).success, false);
  });
  it("refuse le champ piège rempli par les robots", () => {
    assert.equal(contactSchema.safeParse({ ...valid, website: "http://spam" }).success, false);
  });
});

describe("utilitaires de contact", () => {
  it("reconnaît les sujets connus", () => {
    assert.equal(isContactSubject("presse"), true);
    assert.equal(isContactSubject("inconnu"), false);
    assert.equal(subjectLabel("don"), "Don et soutien");
    assert.equal(subjectLabel("donnees"), "Données personnelles (RGPD)");
  });
  it("lit l'adresse du client", () => {
    assert.equal(clientIp(new Headers({ "x-forwarded-for": "1.2.3.4, 10.0.0.1" })), "1.2.3.4");
    assert.equal(clientIp(new Headers({ "x-real-ip": "5.6.7.8" })), "5.6.7.8");
    assert.equal(clientIp(new Headers()), null);
  });
});

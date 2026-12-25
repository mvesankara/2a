import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  amountError, donationFieldErrors, donationSchema, formatEuros, isMethodAvailable, parseAmountToCents,
} from "./donations";
import { bankDetailsFromEnv, generateDonationReference } from "./donations-server";

const valid = {
  amount: "50", frequency: "ponctuel", method: "virement", name: "Awa Diallo",
  email: " Awa@Exemple.FR ", consent: true,
};

describe("montants", () => {
  it("accepte les saisies françaises", () => {
    assert.equal(parseAmountToCents("50"), 5000);
    assert.equal(parseAmountToCents("12,50"), 1250);
    assert.equal(parseAmountToCents("1 000 €"), 100000);
    assert.equal(parseAmountToCents(25), 2500);
  });
  it("refuse les saisies invalides", () => {
    for (const v of ["", "abc", "-5", "1.234", "1e3", "12,5,0"]) assert.equal(parseAmountToCents(v), null, v);
  });
  it("borne le montant", () => {
    assert.match(amountError(50)!, /minimum/);
    assert.match(amountError(1_000_001)!, /contactez/);
    assert.equal(amountError(5000), null);
  });
  it("formate en euros", () => {
    assert.equal(formatEuros(5000).replace(/\s/g, " "), "50 €");
    assert.equal(formatEuros(1250).replace(/\s/g, " "), "12,50 €");
  });
});

describe("donationSchema", () => {
  it("normalise un don valide", () => {
    const d = donationSchema.parse(valid);
    assert.equal(d.amountCents, 5000);
    assert.equal(d.email, "awa@exemple.fr");
    assert.equal(d.receiptAddress, "");
  });
  it("exige l'adresse si un reçu fiscal est demandé", () => {
    const r = donationSchema.safeParse({ ...valid, wantsReceipt: true, receiptAddress: "" });
    assert.equal(r.success, false);
    if (!r.success) assert.ok(donationFieldErrors(r.error).receiptAddress);
  });
  it("signale chaque champ fautif", () => {
    const r = donationSchema.safeParse({ amount: "0", frequency: "annuel", method: "cheque", name: "", email: "x", consent: false });
    assert.equal(r.success, false);
    if (!r.success) {
      assert.deepEqual(Object.keys(donationFieldErrors(r.error)).sort(), ["amount", "consent", "email", "frequency", "method", "name"]);
    }
  });
});

describe("paiement", () => {
  it("n'ouvre que le virement tant qu'aucun prestataire n'est branché", () => {
    assert.equal(isMethodAvailable("virement"), true);
    assert.equal(isMethodAvailable("carte"), false);
    assert.equal(isMethodAvailable("paypal"), false);
  });
  it("génère des références lisibles et variées", () => {
    const refs = new Set(Array.from({ length: 200 }, generateDonationReference));
    assert.equal(refs.size, 200);
    for (const r of refs) assert.match(r, /^DON-[A-HJ-NP-Z2-9]{8}$/);
  });
  it("lit les coordonnées bancaires uniquement si l'IBAN est plausible", () => {
    assert.equal(bankDetailsFromEnv({}), null);
    assert.equal(bankDetailsFromEnv({ DONATION_IBAN: "pas un iban" }), null);
    const b = bankDetailsFromEnv({ DONATION_IBAN: "fr76 3000 6000 0112 3456 7890 189", DONATION_BIC: "AGRIFRPP" });
    assert.equal(b?.iban, "FR76 3000 6000 0112 3456 7890 189");
    assert.equal(b?.bic, "AGRIFRPP");
  });
});

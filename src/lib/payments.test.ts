import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  createPaymentSchema, addPaymentMethodSchema, isCardExpired, computePaymentStats,
  PAYMENT_TYPES, PAYMENT_TYPE_LABELS, PAYMENT_STATUSES, PAYMENT_STATUS_LABELS,
} from "./payments";

describe("createPaymentSchema", () => {
  it("accepte un paiement valide", () => {
    const parsed = createPaymentSchema.safeParse({ label: "Cotisation 2026", type: "cotisation", amount: 30 });
    assert.equal(parsed.success, true);
  });

  it("rejette un libellé vide", () => {
    const parsed = createPaymentSchema.safeParse({ label: "", type: "don", amount: 10 });
    assert.equal(parsed.success, false);
  });

  it("rejette un montant négatif ou nul", () => {
    assert.equal(createPaymentSchema.safeParse({ label: "X", type: "don", amount: 0 }).success, false);
    assert.equal(createPaymentSchema.safeParse({ label: "X", type: "don", amount: -5 }).success, false);
  });

  it("rejette un type inconnu", () => {
    const parsed = createPaymentSchema.safeParse({ label: "X", type: "inconnu", amount: 10 });
    assert.equal(parsed.success, false);
  });

  it("accepte tous les types déclarés", () => {
    for (const type of PAYMENT_TYPES) {
      const parsed = createPaymentSchema.safeParse({ label: "X", type, amount: 10 });
      assert.equal(parsed.success, true);
    }
  });

  it("a un libellé pour chaque type et chaque statut", () => {
    for (const type of PAYMENT_TYPES) assert.ok(PAYMENT_TYPE_LABELS[type]);
    for (const status of PAYMENT_STATUSES) assert.ok(PAYMENT_STATUS_LABELS[status]);
  });
});

describe("addPaymentMethodSchema", () => {
  it("accepte une carte valide", () => {
    const parsed = addPaymentMethodSchema.safeParse({ brand: "visa", last4: "4826", expMonth: 12, expYear: new Date().getFullYear() + 2 });
    assert.equal(parsed.success, true);
  });

  it("rejette un last4 qui n'est pas 4 chiffres", () => {
    assert.equal(addPaymentMethodSchema.safeParse({ brand: "visa", last4: "abc", expMonth: 12, expYear: 2030 }).success, false);
    assert.equal(addPaymentMethodSchema.safeParse({ brand: "visa", last4: "123", expMonth: 12, expYear: 2030 }).success, false);
  });

  it("rejette un mois d'expiration hors bornes", () => {
    assert.equal(addPaymentMethodSchema.safeParse({ brand: "visa", last4: "1234", expMonth: 0, expYear: 2030 }).success, false);
    assert.equal(addPaymentMethodSchema.safeParse({ brand: "visa", last4: "1234", expMonth: 13, expYear: 2030 }).success, false);
  });

  it("rejette une marque inconnue", () => {
    const parsed = addPaymentMethodSchema.safeParse({ brand: "amex", last4: "1234", expMonth: 5, expYear: 2030 });
    assert.equal(parsed.success, false);
  });
});

describe("isCardExpired", () => {
  const now = new Date("2026-12-18T00:00:00.000Z");

  it("retourne true pour une année passée", () => {
    assert.equal(isCardExpired({ expMonth: 1, expYear: 2025 }, now), true);
  });

  it("retourne true pour un mois passé la même année", () => {
    assert.equal(isCardExpired({ expMonth: 1, expYear: 2026 }, now), true);
  });

  it("retourne false pour un mois futur la même année", () => {
    assert.equal(isCardExpired({ expMonth: 12, expYear: 2026 }, now), false);
  });

  it("retourne false pour une année future", () => {
    assert.equal(isCardExpired({ expMonth: 1, expYear: 2027 }, now), false);
  });
});

describe("computePaymentStats", () => {
  it("calcule le total payé uniquement sur les paiements validés", () => {
    const stats = computePaymentStats([
      { amount: 50, status: "valide", paidAt: new Date() },
      { amount: 20, status: "en_attente", paidAt: null },
      { amount: 30, status: "valide", paidAt: new Date() },
    ]);
    assert.equal(stats.totalPaid, 80);
    assert.equal(stats.pendingCount, 1);
    assert.equal(stats.validatedCount, 2);
  });

  it("retourne des totaux nuls pour une liste vide", () => {
    const stats = computePaymentStats([]);
    assert.equal(stats.totalPaid, 0);
    assert.equal(stats.pendingCount, 0);
    assert.equal(stats.validatedCount, 0);
  });

  it("ignore les paiements échoués dans le total payé", () => {
    const stats = computePaymentStats([{ amount: 100, status: "echoue", paidAt: null }]);
    assert.equal(stats.totalPaid, 0);
  });
});

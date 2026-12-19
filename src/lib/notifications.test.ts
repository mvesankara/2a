import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { notificationFilterSchema, periodStartDate, NOTIFICATION_TYPES, NOTIFICATION_TYPE_LABELS } from "./notifications";

describe("notificationFilterSchema", () => {
  it("applique les valeurs par défaut quand rien n'est fourni", () => {
    const parsed = notificationFilterSchema.parse({});
    assert.equal(parsed.tab, "toutes");
    assert.equal(parsed.period, "all");
    assert.equal(parsed.page, 1);
    assert.equal(parsed.pageSize, 8);
  });

  it("accepte tous les onglets valides", () => {
    for (const tab of ["toutes", "non_lues", "lues", "importantes"]) {
      const parsed = notificationFilterSchema.parse({ tab });
      assert.equal(parsed.tab, tab);
    }
  });

  it("rejette un onglet invalide", () => {
    const result = notificationFilterSchema.safeParse({ tab: "inconnu" });
    assert.equal(result.success, false);
  });

  it("accepte tous les types de notification déclarés", () => {
    for (const type of NOTIFICATION_TYPES) {
      const parsed = notificationFilterSchema.parse({ type });
      assert.equal(parsed.type, type);
    }
  });

  it("rejette un type inconnu", () => {
    const result = notificationFilterSchema.safeParse({ type: "inconnu" });
    assert.equal(result.success, false);
  });

  it("plafonne pageSize à 50", () => {
    const result = notificationFilterSchema.safeParse({ pageSize: 51 });
    assert.equal(result.success, false);
  });

  it("rejette une page négative ou nulle", () => {
    const result = notificationFilterSchema.safeParse({ page: 0 });
    assert.equal(result.success, false);
  });

  it("a un libellé pour chaque type déclaré", () => {
    for (const type of NOTIFICATION_TYPES) {
      assert.ok(NOTIFICATION_TYPE_LABELS[type]);
    }
  });
});

describe("periodStartDate", () => {
  const now = new Date("2026-12-17T12:00:00.000Z");

  it("retourne null pour 'all'", () => {
    assert.equal(periodStartDate("all", now), null);
  });

  it("retourne le début du jour pour 'today'", () => {
    const start = periodStartDate("today", now)!;
    assert.equal(start.getHours(), 0);
    assert.equal(start.getMinutes(), 0);
    assert.equal(start.getDate(), now.getDate());
  });

  it("retourne 7 jours en arrière pour 'week'", () => {
    const start = periodStartDate("week", now)!;
    const diffDays = (now.getTime() - start.getTime()) / (1000 * 60 * 60 * 24);
    assert.ok(diffDays >= 6.9 && diffDays <= 7.1);
  });

  it("retourne environ 1 mois en arrière pour 'month'", () => {
    const start = periodStartDate("month", now)!;
    assert.equal(start.getMonth(), (now.getMonth() + 11) % 12);
  });
});

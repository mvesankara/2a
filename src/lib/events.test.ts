import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { canManageEvents, computeEventStatus, canRegisterForEvent, createEventSchema } from "./events";

describe("canManageEvents (RBAC création d'événement)", () => {
  test("autorise administrateur", () => {
    assert.equal(canManageEvents("administrateur"), true);
  });

  test("autorise membre_bureau", () => {
    assert.equal(canManageEvents("membre_bureau"), true);
  });

  test("refuse adherent", () => {
    assert.equal(canManageEvents("adherent"), false);
  });

  test("refuse sympathisant", () => {
    assert.equal(canManageEvents("sympathisant"), false);
  });

  test("refuse un rôle null", () => {
    assert.equal(canManageEvents(null), false);
  });

  test("refuse un rôle undefined", () => {
    assert.equal(canManageEvents(undefined), false);
  });

  test("refuse une chaîne arbitraire non reconnue", () => {
    assert.equal(canManageEvents("super-admin"), false);
  });
});

describe("computeEventStatus", () => {
  test("événement futur (startDate > now) est à_venir", () => {
    const now = new Date("2026-06-01T00:00:00Z");
    const status = computeEventStatus(
      { startDate: new Date("2026-06-10T00:00:00Z"), endDate: null },
      now
    );
    assert.equal(status, "a_venir");
  });

  test("événement sans endDate, now après startDate, est passé", () => {
    const now = new Date("2026-06-15T00:00:00Z");
    const status = computeEventStatus(
      { startDate: new Date("2026-06-10T00:00:00Z"), endDate: null },
      now
    );
    assert.equal(status, "passe");
  });

  test("événement en cours (now entre start et end)", () => {
    const now = new Date("2026-06-11T00:00:00Z");
    const status = computeEventStatus(
      { startDate: new Date("2026-06-10T00:00:00Z"), endDate: new Date("2026-06-20T00:00:00Z") },
      now
    );
    assert.equal(status, "en_cours");
  });

  test("événement multi-jours terminé (now après endDate)", () => {
    const now = new Date("2026-06-25T00:00:00Z");
    const status = computeEventStatus(
      { startDate: new Date("2026-06-10T00:00:00Z"), endDate: new Date("2026-06-20T00:00:00Z") },
      now
    );
    assert.equal(status, "passe");
  });

  test("now exactement égal à startDate est en_cours (borne inclusive)", () => {
    const start = new Date("2026-06-10T00:00:00Z");
    const status = computeEventStatus({ startDate: start, endDate: null }, start);
    assert.equal(status, "en_cours");
  });
});

describe("canRegisterForEvent", () => {
  const futureEvent = {
    startDate: new Date("2026-07-01T00:00:00Z"),
    endDate: new Date("2026-07-01T18:00:00Z"),
    capacity: 10 as number | null,
  };
  const now = new Date("2026-06-01T00:00:00Z");

  test("autorise l'inscription quand il reste des places et pas déjà inscrit", () => {
    const result = canRegisterForEvent({ event: futureEvent, registeredCount: 5, currentStatus: null, now });
    assert.equal(result.allowed, true);
  });

  test("refuse si déjà inscrit", () => {
    const result = canRegisterForEvent({ event: futureEvent, registeredCount: 5, currentStatus: "inscrit", now });
    assert.equal(result.allowed, false);
    assert.equal(result.reason, "already_registered");
  });

  test("refuse si l'événement est complet (registeredCount >= capacity)", () => {
    const result = canRegisterForEvent({ event: futureEvent, registeredCount: 10, currentStatus: null, now });
    assert.equal(result.allowed, false);
    assert.equal(result.reason, "full");
  });

  test("refuse si l'événement est déjà terminé", () => {
    const pastNow = new Date("2026-08-01T00:00:00Z");
    const result = canRegisterForEvent({ event: futureEvent, registeredCount: 2, currentStatus: null, now: pastNow });
    assert.equal(result.allowed, false);
    assert.equal(result.reason, "event_ended");
  });

  test("autorise sans limite quand capacity est null (places illimitées)", () => {
    const unlimitedEvent = { ...futureEvent, capacity: null };
    const result = canRegisterForEvent({ event: unlimitedEvent, registeredCount: 9999, currentStatus: null, now });
    assert.equal(result.allowed, true);
  });

  test("un statut 'rejected'/désinscrit précédent n'empêche pas une nouvelle inscription", () => {
    const result = canRegisterForEvent({ event: futureEvent, registeredCount: 5, currentStatus: "annule", now });
    assert.equal(result.allowed, true);
  });
});

describe("createEventSchema (validation de création)", () => {
  const base = {
    title: "Journée de reboisement",
    startDate: "2026-07-01T08:00:00.000Z",
  };

  test("accepte un payload minimal valide", () => {
    const result = createEventSchema.safeParse(base);
    assert.equal(result.success, true);
  });

  test("rejette un titre vide", () => {
    const result = createEventSchema.safeParse({ ...base, title: "" });
    assert.equal(result.success, false);
  });

  test("rejette un titre absent", () => {
    const result = createEventSchema.safeParse({ startDate: base.startDate });
    assert.equal(result.success, false);
  });

  test("rejette une startDate invalide", () => {
    const result = createEventSchema.safeParse({ ...base, startDate: "not-a-date" });
    assert.equal(result.success, false);
  });

  test("rejette un format non reconnu", () => {
    const result = createEventSchema.safeParse({ ...base, format: "teleportation" });
    assert.equal(result.success, false);
  });

  test("applique la valeur par défaut 'presentiel' quand format est omis", () => {
    const result = createEventSchema.safeParse(base);
    assert.equal(result.success, true);
    if (result.success) assert.equal(result.data.format, "presentiel");
  });

  test("rejette une capacité négative ou nulle", () => {
    const result = createEventSchema.safeParse({ ...base, capacity: -5 });
    assert.equal(result.success, false);
  });

  test("accepte une capacité positive", () => {
    const result = createEventSchema.safeParse({ ...base, capacity: 80 });
    assert.equal(result.success, true);
    if (result.success) assert.equal(result.data.capacity, 80);
  });

  test("rejette un imageUrl qui n'est pas une URL valide", () => {
    const result = createEventSchema.safeParse({ ...base, imageUrl: "not-a-url" });
    assert.equal(result.success, false);
  });

  test("titre trop long (>200) est rejeté", () => {
    const result = createEventSchema.safeParse({ ...base, title: "a".repeat(201) });
    assert.equal(result.success, false);
  });
});

describe("createEventSchema — visibilité, inscriptions et programme (wizard /evenements/nouveau)", () => {
  const base = {
    title: "Journée de reboisement",
    startDate: "2026-07-01T08:00:00.000Z",
  };

  test("applique 'public' par défaut quand visibility est omis", () => {
    const result = createEventSchema.safeParse(base);
    assert.equal(result.success, true);
    if (result.success) assert.equal(result.data.visibility, "public");
  });

  test("accepte les trois valeurs de visibilité valides", () => {
    for (const visibility of ["public", "membres", "prive"] as const) {
      const result = createEventSchema.safeParse({ ...base, visibility });
      assert.equal(result.success, true, `visibility=${visibility} devrait être acceptée`);
    }
  });

  test("rejette une valeur de visibilité inconnue", () => {
    const result = createEventSchema.safeParse({ ...base, visibility: "secret" });
    assert.equal(result.success, false);
  });

  test("applique allowRegistrations=true et isPublished=false par défaut", () => {
    const result = createEventSchema.safeParse(base);
    assert.equal(result.success, true);
    if (result.success) {
      assert.equal(result.data.allowRegistrations, true);
      assert.equal(result.data.isPublished, false);
    }
  });

  test("accepte un programme (schedule) vide par défaut", () => {
    const result = createEventSchema.safeParse(base);
    assert.equal(result.success, true);
    if (result.success) assert.deepEqual(result.data.schedule, []);
  });

  test("accepte un programme avec plusieurs créneaux valides", () => {
    const result = createEventSchema.safeParse({
      ...base,
      schedule: [
        { startTime: "08:00", endTime: "08:30", title: "Accueil" },
        { startTime: "08:30", title: "Présentation" },
      ],
    });
    assert.equal(result.success, true);
    if (result.success) assert.equal(result.data.schedule.length, 2);
  });

  test("rejette un créneau de programme sans titre", () => {
    const result = createEventSchema.safeParse({
      ...base,
      schedule: [{ startTime: "08:00", title: "" }],
    });
    assert.equal(result.success, false);
  });

  test("rejette un créneau de programme sans heure de début", () => {
    const result = createEventSchema.safeParse({
      ...base,
      schedule: [{ startTime: "", title: "Accueil" }],
    });
    assert.equal(result.success, false);
  });

  test("notifyMembers par défaut à false", () => {
    const result = createEventSchema.safeParse(base);
    assert.equal(result.success, true);
    if (result.success) assert.equal(result.data.notifyMembers, false);
  });
});

describe("canManageEvents — cohérence avec la garde RBAC de /evenements/nouveau", () => {
  test("seuls administrateur et membre_bureau peuvent créer un événement", () => {
    const allRoles = ["administrateur", "membre_bureau", "adherent", "sympathisant"];
    const allowed = allRoles.filter((r) => canManageEvents(r));
    assert.deepEqual(allowed.sort(), ["administrateur", "membre_bureau"].sort());
  });
});

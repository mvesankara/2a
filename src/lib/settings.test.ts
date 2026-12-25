import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  updateAccountSchema, updatePreferencesSchema, toggleTwoFactorSchema,
  membershipStatusLabel, LOCALES, THEME_PREFERENCES,
} from "./settings";

describe("updateAccountSchema", () => {
  it("accepte un formulaire valide", () => {
    const parsed = updateAccountSchema.safeParse({ firstName: "Kevin", lastName: "Mouandza", jobTitle: "Formateur" });
    assert.equal(parsed.success, true);
  });

  it("rejette un prénom vide quand fourni", () => {
    assert.equal(updateAccountSchema.safeParse({ firstName: "" }).success, false);
  });

  it("rejette un nom vide quand fourni", () => {
    assert.equal(updateAccountSchema.safeParse({ lastName: "" }).success, false);
  });

  it("accepte un objet vide (champs tous optionnels)", () => {
    assert.equal(updateAccountSchema.safeParse({}).success, true);
  });

  it("rejette une présentation trop longue", () => {
    assert.equal(updateAccountSchema.safeParse({ personalDescription: "a".repeat(501) }).success, false);
  });
});

describe("updatePreferencesSchema", () => {
  it("accepte toutes les locales déclarées", () => {
    for (const locale of LOCALES) {
      assert.equal(updatePreferencesSchema.safeParse({ locale }).success, true);
    }
  });

  it("accepte toutes les préférences de thème déclarées", () => {
    for (const theme of THEME_PREFERENCES) {
      assert.equal(updatePreferencesSchema.safeParse({ themePreference: theme }).success, true);
    }
  });

  it("rejette une locale inconnue", () => {
    assert.equal(updatePreferencesSchema.safeParse({ locale: "de" }).success, false);
  });

  it("rejette un thème inconnu", () => {
    assert.equal(updatePreferencesSchema.safeParse({ themePreference: "neon" }).success, false);
  });
});

describe("toggleTwoFactorSchema", () => {
  it("accepte un booléen", () => {
    assert.equal(toggleTwoFactorSchema.safeParse({ enabled: true }).success, true);
    assert.equal(toggleTwoFactorSchema.safeParse({ enabled: false }).success, true);
  });

  it("rejette une valeur non booléenne", () => {
    assert.equal(toggleTwoFactorSchema.safeParse({ enabled: "true" }).success, false);
  });

  it("rejette l'absence du champ", () => {
    assert.equal(toggleTwoFactorSchema.safeParse({}).success, false);
  });
});

describe("membershipStatusLabel", () => {
  it("retourne 'Membre actif' pour approved", () => {
    assert.equal(membershipStatusLabel("approved"), "Membre actif");
  });

  it("retourne 'En attente de validation' pour pending", () => {
    assert.equal(membershipStatusLabel("pending"), "En attente de validation");
  });

  it("retourne 'Inactif' pour tout autre statut", () => {
    assert.equal(membershipStatusLabel("rejected"), "Inactif");
  });
});

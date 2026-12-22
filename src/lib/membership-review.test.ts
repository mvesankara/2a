import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  assignableRoles, canReviewMemberships, decideReview, displayName, memberListQuerySchema,
  reviewActionSchema, reviewMessage, type ReviewActor, type ReviewTarget,
} from "./membership-review";

const admin: ReviewActor = { profileId: "admin", role: "administrateur" };
const bureau: ReviewActor = { profileId: "bureau", role: "membre_bureau" };
const adherent: ReviewActor = { profileId: "adh", role: "adherent" };
const pending: ReviewTarget = { id: "cand", role: "adherent", status: "pending" };

describe("droits d'examen", () => {
  it("réserve l'examen au bureau et aux administrateurs", () => {
    assert.equal(canReviewMemberships("administrateur"), true);
    assert.equal(canReviewMemberships("membre_bureau"), true);
    assert.equal(canReviewMemberships("adherent"), false);
    assert.equal(canReviewMemberships(null), false);
  });
  it("limite les rôles attribuables par le bureau", () => {
    assert.deepEqual(assignableRoles("membre_bureau"), ["adherent", "sympathisant"]);
    assert.equal(assignableRoles("administrateur").length, 4);
    assert.deepEqual(assignableRoles("adherent"), []);
  });
});

describe("decideReview", () => {
  it("refuse un adhérent simple", () => {
    const r = decideReview(adherent, pending, { action: "approve", role: "adherent" });
    assert.equal(r.ok, false);
    if (!r.ok) assert.equal(r.status, 403);
  });
  it("interdit de modifier sa propre adhésion", () => {
    const r = decideReview(admin, { id: "admin", role: "administrateur", status: "pending" }, { action: "approve", role: "administrateur" });
    assert.equal(r.ok, false);
  });
  it("valide une demande avec le rôle choisi", () => {
    const r = decideReview(bureau, pending, { action: "approve", role: "sympathisant" });
    assert.deepEqual(r, { ok: true, data: { status: "approved", role: "sympathisant", rejectionReason: null } });
  });
  it("empêche le bureau de nommer un administrateur ou de toucher un membre du bureau", () => {
    assert.equal(decideReview(bureau, pending, { action: "approve", role: "administrateur" }).ok, false);
    const other: ReviewTarget = { id: "b2", role: "membre_bureau", status: "approved" };
    assert.equal(decideReview(bureau, other, { action: "change_role", role: "adherent" }).ok, false);
    assert.equal(decideReview(admin, other, { action: "change_role", role: "adherent" }).ok, true);
  });
  it("conserve le motif de refus et l'efface à la réouverture", () => {
    const rej = decideReview(admin, pending, { action: "reject", reason: "Dossier incomplet" });
    assert.equal(rej.ok && rej.data.rejectionReason, "Dossier incomplet");
    const reopened = decideReview(admin, { ...pending, status: "rejected" }, { action: "reopen" });
    assert.deepEqual(reopened, { ok: true, data: { status: "pending", role: "adherent", rejectionReason: null } });
  });
  it("signale les transitions sans effet (409)", () => {
    const approved: ReviewTarget = { ...pending, status: "approved" };
    for (const [target, action] of [
      [approved, { action: "approve", role: "adherent" }],
      [{ ...pending, status: "rejected" }, { action: "reject", reason: "Déjà fait" }],
      [pending, { action: "reopen" }],
      [pending, { action: "change_role", role: "sympathisant" }],
      [approved, { action: "change_role", role: "adherent" }],
    ] as const) {
      const r = decideReview(admin, target as ReviewTarget, action);
      assert.equal(r.ok, false);
      if (!r.ok) assert.equal(r.status, 409);
    }
  });
});

describe("schémas", () => {
  it("exige un motif de refus", () => {
    assert.equal(reviewActionSchema.safeParse({ action: "reject", reason: "  " }).success, false);
    assert.equal(reviewActionSchema.safeParse({ action: "approve", role: "roi" }).success, false);
  });
  it("normalise les filtres de liste", () => {
    const parsed = memberListQuerySchema.parse({ q: "  " });
    assert.equal(parsed.status, "pending");
    assert.equal(parsed.page, 1);
    assert.equal(parsed.q, undefined);
    assert.equal(memberListQuerySchema.safeParse({ status: "banni" }).success, false);
  });
});

describe("messages", () => {
  it("rédige la notification de validation et de refus", () => {
    assert.match(reviewMessage("approve", { role: "adherent", rejectionReason: null })!.message, /Adhérent/);
    assert.match(reviewMessage("reject", { role: null, rejectionReason: "Pièce illisible" })!.message, /Pièce illisible/);
    assert.equal(reviewMessage("reopen", { role: null, rejectionReason: null }), null);
  });
  it("construit un nom affichable", () => {
    assert.equal(displayName({ firstName: "Awa", lastName: "D." }), "Awa D.");
    assert.equal(displayName({ email: "x@y.z" }), "x@y.z");
  });
});

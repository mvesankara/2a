import { describe, it } from "node:test";
import assert from "node:assert/strict";
import path from "path";
import { resolveIdDocument, safeJoin, validateIdDocument } from "./private-storage";

describe("stockage privé", () => {
  it("refuse de sortir du dossier racine", () => {
    const root = path.resolve("/srv/private");
    assert.equal(safeJoin(root, "id-documents/a.pdf"), "/srv/private/id-documents/a.pdf");
    assert.equal(safeJoin(root, "../secret"), null);
    assert.equal(safeJoin(root, "/etc/passwd"), null);
    assert.equal(resolveIdDocument("private:../../.env"), null);
    assert.equal(resolveIdDocument("/uploads/documents/../../../.env"), null);
  });
  it("ignore les valeurs inconnues", () => {
    assert.equal(resolveIdDocument(null), null);
    assert.equal(resolveIdDocument("https://exemple.com/id.pdf"), null);
  });
  it("déduit le type de contenu de l'extension", () => {
    assert.equal(resolveIdDocument("private:id-documents/x.pdf")?.contentType, "application/pdf");
    assert.equal(resolveIdDocument("/uploads/documents/u-id.jpeg")?.contentType, "image/jpeg");
    assert.equal(resolveIdDocument("/uploads/documents/u-id.html")?.contentType, "application/octet-stream");
  });
  it("valide format et taille", () => {
    assert.equal(validateIdDocument({ type: "application/pdf", size: 1000 }), null);
    assert.match(validateIdDocument({ type: "text/html", size: 10 })!, /Format/);
    assert.match(validateIdDocument({ type: "image/png", size: 6 * 1024 * 1024 })!, /5 Mo/);
  });
});

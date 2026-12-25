import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  createFolderSchema, shareDocumentSchema, formatBytes, storageUsagePercent,
  ALLOWED_DOCUMENT_TYPES, STORAGE_QUOTA_BYTES,
} from "./documents";

describe("createFolderSchema", () => {
  it("accepte un nom valide", () => {
    assert.equal(createFolderSchema.safeParse({ name: "Finances 2026" }).success, true);
  });

  it("rejette un nom vide", () => {
    assert.equal(createFolderSchema.safeParse({ name: "" }).success, false);
  });

  it("rejette un nom trop long", () => {
    assert.equal(createFolderSchema.safeParse({ name: "a".repeat(151) }).success, false);
  });
});

describe("shareDocumentSchema", () => {
  it("accepte une liste de profils valide", () => {
    assert.equal(shareDocumentSchema.safeParse({ profileIds: ["a", "b"] }).success, true);
  });

  it("rejette une liste vide", () => {
    assert.equal(shareDocumentSchema.safeParse({ profileIds: [] }).success, false);
  });

  it("rejette l'absence de profileIds", () => {
    assert.equal(shareDocumentSchema.safeParse({}).success, false);
  });
});

describe("formatBytes", () => {
  it("retourne un tiret pour null ou 0", () => {
    assert.equal(formatBytes(null), "—");
    assert.equal(formatBytes(0), "—");
  });

  it("formate en octets sous 1024", () => {
    assert.equal(formatBytes(500), "500 o");
  });

  it("formate en Ko", () => {
    assert.equal(formatBytes(324 * 1024), "324.0 Ko");
  });

  it("formate en Mo", () => {
    assert.equal(formatBytes(1.2 * 1024 * 1024), "1.2 Mo");
  });

  it("formate en Go", () => {
    assert.equal(formatBytes(2.4 * 1024 * 1024 * 1024), "2.4 Go");
  });
});

describe("storageUsagePercent", () => {
  it("calcule le pourcentage correctement", () => {
    assert.equal(storageUsagePercent(2.4 * 1024 * 1024 * 1024, STORAGE_QUOTA_BYTES), 24);
  });

  it("plafonne à 100 si dépassement", () => {
    assert.equal(storageUsagePercent(STORAGE_QUOTA_BYTES * 2, STORAGE_QUOTA_BYTES), 100);
  });

  it("retourne 0 pour un quota nul ou négatif", () => {
    assert.equal(storageUsagePercent(100, 0), 0);
  });

  it("retourne 0 pour un usage nul", () => {
    assert.equal(storageUsagePercent(0, STORAGE_QUOTA_BYTES), 0);
  });
});

describe("ALLOWED_DOCUMENT_TYPES", () => {
  it("couvre PDF, Word, Excel et images", () => {
    assert.equal(ALLOWED_DOCUMENT_TYPES["application/pdf"], "PDF");
    assert.equal(ALLOWED_DOCUMENT_TYPES["application/vnd.openxmlformats-officedocument.wordprocessingml.document"], "DOCX");
    assert.equal(ALLOWED_DOCUMENT_TYPES["application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"], "XLSX");
    assert.equal(ALLOWED_DOCUMENT_TYPES["image/png"], "PNG");
  });

  it("ne couvre pas un type arbitraire dangereux", () => {
    assert.equal(ALLOWED_DOCUMENT_TYPES["application/x-msdownload"], undefined);
  });
});

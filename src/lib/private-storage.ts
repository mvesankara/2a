import { randomUUID } from "crypto";
import { mkdir, readFile, unlink, writeFile } from "fs/promises";
import path from "path";

/**
 * Stockage des fichiers sensibles (pièces d'identité) HORS de `public/`.
 * Ils ne sont jamais servis directement : une route API vérifie les droits avant de les lire.
 * En production, faire pointer PRIVATE_STORAGE_DIR vers un volume persistant et sauvegardé.
 */

const PRIVATE_PREFIX = "private:";
const LEGACY_PUBLIC_PREFIX = "/uploads/documents/";

export const ID_DOCUMENT_MAX_BYTES = 5 * 1024 * 1024;
export const ID_DOCUMENT_TYPES: Record<string, string> = {
  "application/pdf": "pdf",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};
const CONTENT_TYPES: Record<string, string> = Object.fromEntries(
  Object.entries(ID_DOCUMENT_TYPES).map(([mime, ext]) => [ext, mime]),
);

function privateRoot(): string {
  return path.resolve(process.env.PRIVATE_STORAGE_DIR ?? path.join(process.cwd(), "storage", "private"));
}

/** Résout `relative` sous `root` en refusant toute sortie du dossier (../, chemins absolus). */
export function safeJoin(root: string, relative: string): string | null {
  const resolved = path.resolve(root, relative);
  return resolved.startsWith(root + path.sep) ? resolved : null;
}

export function validateIdDocument(file: { type: string; size: number }): string | null {
  if (!ID_DOCUMENT_TYPES[file.type]) return "Format non accepté (PDF, JPG, PNG ou WebP).";
  if (file.size > ID_DOCUMENT_MAX_BYTES) return "Le fichier ne doit pas dépasser 5 Mo.";
  if (file.size === 0) return "Le fichier est vide.";
  return null;
}

/** Enregistre la pièce et renvoie la valeur à stocker dans `profile.idDocumentUrl`. */
export async function saveIdDocument(file: File): Promise<string> {
  const ext = ID_DOCUMENT_TYPES[file.type];
  const relative = `id-documents/${randomUUID()}.${ext}`;
  const target = safeJoin(privateRoot(), relative)!;
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, Buffer.from(await file.arrayBuffer()), { mode: 0o600 });
  return PRIVATE_PREFIX + relative;
}

/** Chemin disque d'une pièce, y compris les anciennes pièces déposées dans public/ avant cette correction. */
export function resolveIdDocument(stored: string | null | undefined): { filePath: string; contentType: string } | null {
  if (!stored) return null;
  let filePath: string | null = null;
  if (stored.startsWith(PRIVATE_PREFIX)) {
    filePath = safeJoin(privateRoot(), stored.slice(PRIVATE_PREFIX.length));
  } else if (stored.startsWith(LEGACY_PUBLIC_PREFIX)) {
    filePath = safeJoin(path.resolve(process.cwd(), "public", "uploads", "documents"), stored.slice(LEGACY_PUBLIC_PREFIX.length));
  }
  if (!filePath) return null;
  const ext = path.extname(filePath).slice(1).toLowerCase().replace("jpeg", "jpg");
  return { filePath, contentType: CONTENT_TYPES[ext] ?? "application/octet-stream" };
}

export async function readIdDocument(stored: string | null | undefined) {
  const resolved = resolveIdDocument(stored);
  if (!resolved) return null;
  try {
    return { ...resolved, data: await readFile(resolved.filePath) };
  } catch {
    return null;
  }
}

export async function deleteIdDocument(stored: string | null | undefined): Promise<void> {
  const resolved = resolveIdDocument(stored);
  if (resolved) await unlink(resolved.filePath).catch(() => undefined);
}

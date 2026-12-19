import { z } from "zod";

export const STORAGE_QUOTA_BYTES = 10 * 1024 * 1024 * 1024; // 10 Go

export const DOCUMENT_CATEGORIES = [
  "Reboisement",
  "Événements",
  "Énergie solaire",
  "Finances",
  "Formation",
  "Autre",
] as const;

export const createFolderSchema = z.object({
  name: z.string().trim().min(1, "Le nom du dossier est requis").max(150),
});

export const shareDocumentSchema = z.object({
  profileIds: z.array(z.string().trim().min(1)).min(1, "Sélectionnez au moins un membre").max(50),
});

export const ALLOWED_DOCUMENT_TYPES: Record<string, string> = {
  "application/pdf": "PDF",
  "application/msword": "DOCX",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "DOCX",
  "application/vnd.ms-excel": "XLSX",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "XLSX",
  "image/jpeg": "JPG",
  "image/png": "PNG",
  "image/jpg": "JPG",
};

export const MAX_DOCUMENT_SIZE_BYTES = 20 * 1024 * 1024; // 20 Mo

export function formatBytes(bytes: number | null): string {
  if (bytes === null || bytes === 0) return "—";
  const units = ["o", "Ko", "Mo", "Go"];
  let value = bytes;
  let unitIndex = 0;
  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024;
    unitIndex++;
  }
  return `${value.toFixed(unitIndex === 0 ? 0 : 1)} ${units[unitIndex]}`;
}

export function storageUsagePercent(usedBytes: number, quotaBytes: number = STORAGE_QUOTA_BYTES): number {
  if (quotaBytes <= 0) return 0;
  return Math.min(100, Math.round((usedBytes / quotaBytes) * 100));
}

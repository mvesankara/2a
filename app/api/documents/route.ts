import { NextRequest, NextResponse } from "next/server";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import { randomUUID } from "crypto";
import prisma from "@/lib/prisma";
import { requireAuthApi } from "@/lib/auth-middleware";
import { ALLOWED_DOCUMENT_TYPES, MAX_DOCUMENT_SIZE_BYTES, STORAGE_QUOTA_BYTES } from "@/lib/documents";

type TabKey = "tous" | "mes_documents" | "partages" | "recents" | "favoris";

export async function GET(request: NextRequest) {
  return requireAuthApi(request, async (req, { userId }) => {
    const profile = await prisma.profile.findUnique({ where: { userId }, select: { id: true } });
    if (!profile) return NextResponse.json({ documents: [], stats: { documents: 0, folders: 0, sharedWithMe: 0, favorites: 0 }, storageUsedBytes: 0 });

    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search")?.trim();
    const fileType = searchParams.get("type");
    const projectId = searchParams.get("project");
    const sort = searchParams.get("sort") ?? "recent";
    const tab = (searchParams.get("tab") ?? "tous") as TabKey;
    const folderId = searchParams.get("folder");
    const page = Math.max(1, Number(searchParams.get("page") ?? 1));
    const pageSize = Math.min(50, Math.max(1, Number(searchParams.get("pageSize") ?? 5)));

    const visibilityWhere = {
      OR: [
        { ownerId: profile.id },
        { isPublic: true },
        { shares: { some: { profileId: profile.id } } },
      ],
    };

    const tabWhere =
      tab === "mes_documents" ? { ownerId: profile.id } :
      tab === "partages" ? { shares: { some: { profileId: profile.id } }, ownerId: { not: profile.id } } :
      tab === "favoris" ? { isFavorite: true, ownerId: profile.id } :
      {};

    const where = {
      AND: [
        visibilityWhere,
        tabWhere,
        search ? { name: { contains: search, mode: "insensitive" as const } } : {},
        fileType ? { fileType } : {},
        projectId ? { projectId } : {},
        folderId ? { folderId } : {},
      ],
    };

    const orderBy =
      sort === "name" ? { name: "asc" as const } :
      sort === "size" ? { sizeBytes: "desc" as const } :
      tab === "recents" ? { updatedAt: "desc" as const } :
      { createdAt: "desc" as const };

    const [documents, total, documentsCount, foldersCount, sharedCount, favoritesCount, allMine] = await Promise.all([
      prisma.document.findMany({
        where,
        include: {
          project: { select: { id: true, name: true } },
          event: { select: { id: true, title: true } },
          folder: { select: { id: true, name: true } },
          owner: { select: { id: true, firstName: true, lastName: true } },
          shares: { select: { profileId: true } },
        },
        orderBy,
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.document.count({ where }),
      prisma.document.count({ where: visibilityWhere }),
      prisma.documentFolder.count({ where: { ownerId: profile.id } }),
      prisma.document.count({ where: { shares: { some: { profileId: profile.id } }, ownerId: { not: profile.id } } }),
      prisma.document.count({ where: { isFavorite: true, ownerId: profile.id } }),
      prisma.document.findMany({ where: { ownerId: profile.id }, select: { sizeBytes: true } }),
    ]);

    const storageUsedBytes = allMine.reduce((sum, d) => sum + (d.sizeBytes ?? 0), 0);

    return NextResponse.json({
      documents,
      total,
      page,
      pageSize,
      stats: { documents: documentsCount, folders: foldersCount, sharedWithMe: sharedCount, favorites: favoritesCount },
      storageUsedBytes,
      storageQuotaBytes: STORAGE_QUOTA_BYTES,
    });
  });
}

export async function POST(request: NextRequest) {
  return requireAuthApi(request, async (req, { userId }) => {
    const profile = await prisma.profile.findUnique({ where: { userId }, select: { id: true } });
    if (!profile) return NextResponse.json({ error: "Profil introuvable" }, { status: 404 });

    const form = await req.formData().catch(() => null);
    const file = form?.get("file") as File | null;
    const folderId = form?.get("folderId") as string | null;
    if (!file) return NextResponse.json({ error: "Aucun fichier fourni" }, { status: 400 });

    const fileType = ALLOWED_DOCUMENT_TYPES[file.type];
    if (!fileType) {
      return NextResponse.json({ error: "Type de fichier non autorisé (PDF, Word, Excel, image uniquement)" }, { status: 400 });
    }
    if (file.size > MAX_DOCUMENT_SIZE_BYTES) {
      return NextResponse.json({ error: "Fichier trop volumineux (max 20 Mo)" }, { status: 400 });
    }

    if (folderId) {
      const folder = await prisma.documentFolder.findFirst({ where: { id: folderId, ownerId: profile.id } });
      if (!folder) return NextResponse.json({ error: "Dossier introuvable" }, { status: 404 });
    }

    const id = randomUUID();
    const ext = file.name.split(".").pop()?.toLowerCase() || "bin";
    const dir = path.join(process.cwd(), "public", "uploads", "documents");
    await mkdir(dir, { recursive: true });
    const filename = `${id}.${ext}`;
    await writeFile(path.join(dir, filename), Buffer.from(await file.arrayBuffer()));

    const document = await prisma.document.create({
      data: {
        id,
        name: file.name,
        fileType,
        url: `/uploads/documents/${filename}`,
        sizeBytes: file.size,
        isPublic: false,
        ownerId: profile.id,
        folderId: folderId || null,
      },
    });

    return NextResponse.json(document, { status: 201 });
  });
}

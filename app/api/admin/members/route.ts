import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import prisma from "@/lib/prisma";
import { requireReviewerApi } from "@/lib/membership-admin";
import { MEMBERS_PER_PAGE, memberListQuerySchema } from "@/lib/membership-review";

// GET /api/admin/members?status=pending|approved|rejected|all&q=&page=
export async function GET(request: NextRequest) {
  return requireReviewerApi(request, async () => {
    const parsed = memberListQuerySchema.safeParse(Object.fromEntries(request.nextUrl.searchParams));
    if (!parsed.success) {
      return NextResponse.json({ error: "Filtres invalides" }, { status: 400 });
    }
    const { status, q, page } = parsed.data;

    const search: Prisma.ProfileWhereInput | undefined = q
      ? {
          OR: [
            { fullName: { contains: q, mode: "insensitive" } },
            { firstName: { contains: q, mode: "insensitive" } },
            { lastName: { contains: q, mode: "insensitive" } },
            { email: { contains: q, mode: "insensitive" } },
            { city: { contains: q, mode: "insensitive" } },
          ],
        }
      : undefined;
    const where: Prisma.ProfileWhereInput = { ...(status !== "all" ? { status } : {}), ...search };

    const [total, members, grouped] = await Promise.all([
      prisma.profile.count({ where }),
      prisma.profile.findMany({
        where,
        // Les demandes en attente se traitent de la plus ancienne à la plus récente.
        orderBy: { createdAt: status === "pending" ? "asc" : "desc" },
        skip: (page - 1) * MEMBERS_PER_PAGE,
        take: MEMBERS_PER_PAGE,
        select: {
          id: true, firstName: true, lastName: true, fullName: true, email: true, phone: true,
          avatarUrl: true, city: true, country: true, address: true, dateOfBirth: true, gender: true,
          profession: true, motivation: true, howDidYouHear: true, role: true, status: true,
          createdAt: true, reviewedAt: true, rejectionReason: true, idDocumentUrl: true,
          reviewedBy: { select: { fullName: true, firstName: true, lastName: true } },
        },
      }),
      prisma.profile.groupBy({ by: ["status"], _count: { _all: true } }),
    ]);

    const counts = { pending: 0, approved: 0, rejected: 0 };
    for (const g of grouped) counts[g.status] = g._count._all;

    return NextResponse.json({
      members: members.map(({ idDocumentUrl, ...m }) => ({ ...m, hasIdDocument: !!idDocumentUrl })),
      counts,
      page,
      pageCount: Math.max(1, Math.ceil(total / MEMBERS_PER_PAGE)),
      total,
    });
  });
}

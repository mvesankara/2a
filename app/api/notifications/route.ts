import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuthApi } from "@/lib/auth-middleware";
import { notificationFilterSchema, periodStartDate } from "@/lib/notifications";

export async function GET(request: NextRequest) {
  return requireAuthApi(request, async (req, { userId }) => {
    const profile = await prisma.profile.findUnique({ where: { userId }, select: { id: true } });
    if (!profile) {
      return NextResponse.json({ notifications: [], total: 0, stats: { total: 0, unread: 0, read: 0, important: 0 } });
    }

    const { searchParams } = new URL(req.url);
    const parsed = notificationFilterSchema.safeParse({
      tab: searchParams.get("tab") ?? undefined,
      type: searchParams.get("type") ?? undefined,
      period: searchParams.get("period") ?? undefined,
      page: searchParams.get("page") ?? undefined,
      pageSize: searchParams.get("pageSize") ?? undefined,
    });
    if (!parsed.success) {
      return NextResponse.json({ error: "Paramètres invalides", details: parsed.error.flatten() }, { status: 400 });
    }
    const { tab, type, period, page, pageSize } = parsed.data;

    const now = new Date();
    const since = periodStartDate(period, now);

    const baseWhere = {
      userId: profile.id,
      ...(type ? { type } : {}),
      ...(since ? { createdAt: { gte: since } } : {}),
    };

    const tabWhere =
      tab === "non_lues" ? { isRead: false } :
      tab === "lues" ? { isRead: true } :
      tab === "importantes" ? { isImportant: true } :
      {};

    const where = { ...baseWhere, ...tabWhere };

    const [notifications, total, stats] = await Promise.all([
      prisma.notification.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.notification.count({ where }),
      Promise.all([
        prisma.notification.count({ where: baseWhere }),
        prisma.notification.count({ where: { ...baseWhere, isRead: false } }),
        prisma.notification.count({ where: { ...baseWhere, isRead: true } }),
        prisma.notification.count({ where: { ...baseWhere, isImportant: true } }),
      ]).then(([totalCount, unread, read, important]) => ({ total: totalCount, unread, read, important })),
    ]);

    return NextResponse.json({
      notifications,
      total,
      page,
      pageSize,
      stats,
    });
  });
}

export async function PATCH(request: NextRequest) {
  return requireAuthApi(request, async (req, { userId }) => {
    const profile = await prisma.profile.findUnique({ where: { userId }, select: { id: true } });
    if (!profile) {
      return NextResponse.json({ error: "Profil introuvable" }, { status: 404 });
    }

    const body = await req.json().catch(() => ({}));
    if (body?.action !== "mark_all_read") {
      return NextResponse.json({ error: "Action inconnue" }, { status: 400 });
    }

    await prisma.notification.updateMany({
      where: { userId: profile.id, isRead: false },
      data: { isRead: true },
    });

    return NextResponse.json({ ok: true });
  });
}

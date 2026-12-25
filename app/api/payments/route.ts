import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuthApi } from "@/lib/auth-middleware";
import { createPaymentSchema, computePaymentStats } from "@/lib/payments";

export async function GET(request: NextRequest) {
  return requireAuthApi(request, async (req, { userId }) => {
    const profile = await prisma.profile.findUnique({ where: { userId }, select: { id: true } });
    if (!profile) {
      return NextResponse.json({ payments: [], stats: { totalPaid: 0, pendingCount: 0, validatedCount: 0 } });
    }

    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search")?.trim();
    const type = searchParams.get("type");
    const status = searchParams.get("status");
    const year = searchParams.get("year");

    const where = {
      profileId: profile.id,
      ...(search ? { label: { contains: search, mode: "insensitive" as const } } : {}),
      ...(type ? { type } : {}),
      ...(status ? { status } : {}),
      ...(year
        ? {
            createdAt: {
              gte: new Date(`${year}-01-01T00:00:00.000Z`),
              lt: new Date(`${Number(year) + 1}-01-01T00:00:00.000Z`),
            },
          }
        : {}),
    };

    const allForStats = await prisma.payment.findMany({
      where: { profileId: profile.id },
      select: { amount: true, status: true, paidAt: true, type: true },
    });

    const payments = await prisma.payment.findMany({
      where,
      orderBy: { createdAt: "desc" },
    });

    const stats = computePaymentStats(allForStats);
    const byType = {
      contribution: allForStats.filter((p) => p.type === "contribution" && p.status === "valide").reduce((s, p) => s + p.amount, 0),
      evenement: allForStats.filter((p) => p.type === "evenement" && p.status === "valide").reduce((s, p) => s + p.amount, 0),
      cotisation: allForStats.filter((p) => p.type === "cotisation" && p.status === "valide").reduce((s, p) => s + p.amount, 0),
      don: allForStats.filter((p) => p.type === "don" && p.status === "valide").reduce((s, p) => s + p.amount, 0),
    };

    const nextPayment = await prisma.payment.findFirst({
      where: { profileId: profile.id, status: "en_attente" },
      orderBy: { createdAt: "asc" },
    });

    return NextResponse.json({ payments, stats, byType, nextPayment });
  });
}

export async function POST(request: NextRequest) {
  return requireAuthApi(request, async (req, { userId }) => {
    const profile = await prisma.profile.findUnique({ where: { userId }, select: { id: true } });
    if (!profile) return NextResponse.json({ error: "Profil introuvable" }, { status: 404 });

    const body = await req.json().catch(() => null);
    const parsed = createPaymentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Données invalides", details: parsed.error.flatten() }, { status: 400 });
    }
    const { label, type, amount, relatedEntityId, relatedEntityType, paymentMethodId } = parsed.data;

    if (paymentMethodId) {
      const method = await prisma.paymentMethod.findFirst({ where: { id: paymentMethodId, profileId: profile.id } });
      if (!method) {
        return NextResponse.json({ error: "Moyen de paiement introuvable" }, { status: 404 });
      }
    }

    const payment = await prisma.payment.create({
      data: {
        profileId: profile.id,
        label,
        type,
        amount,
        status: "valide",
        paidAt: new Date(),
        relatedEntityId: relatedEntityId ?? null,
        relatedEntityType: relatedEntityType ?? null,
      },
    });

    return NextResponse.json(payment, { status: 201 });
  });
}

import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuthApi } from "@/lib/auth-middleware";

export async function GET(request: NextRequest) {
  return requireAuthApi(request, async (req, { userId }) => {
    const profile = await prisma.profile.findUnique({ where: { userId }, select: { id: true } });
    if (!profile) return NextResponse.json([]);

    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search")?.trim();

    const contacts = await prisma.profile.findMany({
      where: {
        status: "approved",
        id: { not: profile.id },
        ...(search
          ? {
              OR: [
                { firstName: { contains: search, mode: "insensitive" } },
                { lastName: { contains: search, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      select: { id: true, firstName: true, lastName: true, avatarUrl: true, role: true },
      orderBy: [{ firstName: "asc" }, { lastName: "asc" }],
      take: 50,
    });

    return NextResponse.json(contacts);
  });
}

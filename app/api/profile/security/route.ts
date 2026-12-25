import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuthApi } from "@/lib/auth-middleware";
import { toggleTwoFactorSchema } from "@/lib/settings";

export async function PATCH(request: NextRequest) {
  return requireAuthApi(request, async (req, { userId }) => {
    const body = await req.json().catch(() => null);
    const parsed = toggleTwoFactorSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Données invalides", details: parsed.error.flatten() }, { status: 400 });
    }

    const profile = await prisma.profile.update({
      where: { userId },
      data: { twoFactorEnabled: parsed.data.enabled },
    });

    return NextResponse.json({ twoFactorEnabled: profile.twoFactorEnabled });
  });
}

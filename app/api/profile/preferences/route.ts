import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuthApi } from "@/lib/auth-middleware";
import { updatePreferencesSchema } from "@/lib/settings";

export async function PATCH(request: NextRequest) {
  return requireAuthApi(request, async (req, { userId }) => {
    const body = await req.json().catch(() => null);
    const parsed = updatePreferencesSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Données invalides", details: parsed.error.flatten() }, { status: 400 });
    }

    const profile = await prisma.profile.update({
      where: { userId },
      data: parsed.data,
    });

    return NextResponse.json(profile);
  });
}

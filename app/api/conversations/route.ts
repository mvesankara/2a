import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuthApi } from "@/lib/auth-middleware";
import { createDirectConversationSchema, conversationDisplayName } from "@/lib/messaging";

export async function GET(request: NextRequest) {
  return requireAuthApi(request, async (_req, { userId }) => {
    const profile = await prisma.profile.findUnique({ where: { userId }, select: { id: true } });
    if (!profile) return NextResponse.json([]);

    const conversations = await prisma.conversation.findMany({
      where: { participants: { some: { profileId: profile.id } } },
      include: {
        project: { select: { id: true, name: true } },
        participants: {
          include: { profile: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } } },
        },
        messages: { orderBy: { createdAt: "desc" }, take: 1 },
      },
      orderBy: { updatedAt: "desc" },
    });

    const result = conversations.map((c) => {
      const me = c.participants.find((p) => p.profileId === profile.id);
      const others = c.participants.filter((p) => p.profileId !== profile.id).map((p) => p.profile);
      const lastMessage = c.messages[0] ?? null;
      const unread = me?.lastReadAt && lastMessage ? lastMessage.createdAt > me.lastReadAt : Boolean(lastMessage);

      return {
        id: c.id,
        type: c.type,
        title: conversationDisplayName({
          conversation: { type: c.type, title: c.title, project: c.project },
          otherParticipants: others,
        }),
        project: c.project,
        participants: others.map((p) => ({ id: p.id, firstName: p.firstName, lastName: p.lastName, avatarUrl: p.avatarUrl })),
        lastMessage: lastMessage ? { content: lastMessage.content, createdAt: lastMessage.createdAt, senderId: lastMessage.senderId } : null,
        unread,
        updatedAt: c.updatedAt,
      };
    });

    return NextResponse.json(result);
  });
}

export async function POST(request: NextRequest) {
  return requireAuthApi(request, async (req, { userId }) => {
    const profile = await prisma.profile.findUnique({ where: { userId }, select: { id: true } });
    if (!profile) return NextResponse.json({ error: "Profil introuvable" }, { status: 404 });

    const body = await req.json().catch(() => null);
    const parsed = createDirectConversationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Données invalides", details: parsed.error.flatten() }, { status: 400 });
    }
    const { profileId: targetId } = parsed.data;

    if (targetId === profile.id) {
      return NextResponse.json({ error: "Impossible de démarrer une conversation avec soi-même" }, { status: 400 });
    }

    const target = await prisma.profile.findUnique({ where: { id: targetId }, select: { id: true } });
    if (!target) {
      return NextResponse.json({ error: "Destinataire introuvable" }, { status: 404 });
    }

    const existing = await prisma.conversation.findFirst({
      where: {
        type: "direct",
        AND: [
          { participants: { some: { profileId: profile.id } } },
          { participants: { some: { profileId: targetId } } },
        ],
      },
    });
    if (existing) {
      return NextResponse.json({ id: existing.id }, { status: 200 });
    }

    const conversation = await prisma.conversation.create({
      data: {
        type: "direct",
        participants: {
          create: [{ profileId: profile.id }, { profileId: targetId }],
        },
      },
    });

    return NextResponse.json({ id: conversation.id }, { status: 201 });
  });
}

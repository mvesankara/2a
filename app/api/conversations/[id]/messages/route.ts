import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireAuthApi } from "@/lib/auth-middleware";
import { createMessageSchema, isConversationParticipant } from "@/lib/messaging";

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return requireAuthApi(request, async (_req, { userId }) => {
    const profile = await prisma.profile.findUnique({ where: { userId }, select: { id: true } });
    if (!profile) return NextResponse.json({ error: "Profil introuvable" }, { status: 404 });

    const conversation = await prisma.conversation.findUnique({
      where: { id },
      include: { participants: { select: { profileId: true } } },
    });
    if (!conversation || !isConversationParticipant(conversation.participants, profile.id)) {
      return NextResponse.json({ error: "Conversation introuvable" }, { status: 404 });
    }

    const messages = await prisma.message.findMany({
      where: { conversationId: id },
      include: { sender: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } } },
      orderBy: { createdAt: "asc" },
      take: 200,
    });

    await prisma.conversationParticipant.update({
      where: { conversationId_profileId: { conversationId: id, profileId: profile.id } },
      data: { lastReadAt: new Date() },
    });

    return NextResponse.json(messages);
  });
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return requireAuthApi(request, async (req, { userId }) => {
    const profile = await prisma.profile.findUnique({ where: { userId }, select: { id: true } });
    if (!profile) return NextResponse.json({ error: "Profil introuvable" }, { status: 404 });

    const conversation = await prisma.conversation.findUnique({
      where: { id },
      include: { participants: { select: { profileId: true } } },
    });
    if (!conversation || !isConversationParticipant(conversation.participants, profile.id)) {
      return NextResponse.json({ error: "Conversation introuvable" }, { status: 404 });
    }

    const body = await req.json().catch(() => null);
    const parsed = createMessageSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Message invalide", details: parsed.error.flatten() }, { status: 400 });
    }

    const [message] = await prisma.$transaction([
      prisma.message.create({
        data: { conversationId: id, senderId: profile.id, content: parsed.data.content },
        include: { sender: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } } },
      }),
      prisma.conversation.update({ where: { id }, data: { updatedAt: new Date() } }),
      prisma.conversationParticipant.update({
        where: { conversationId_profileId: { conversationId: id, profileId: profile.id } },
        data: { lastReadAt: new Date() },
      }),
    ]);

    return NextResponse.json(message, { status: 201 });
  });
}

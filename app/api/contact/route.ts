import { createHash } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getUserFromRequest } from "@/lib/auth-middleware";
import { CONTACT_EMAIL } from "@/lib/association";
import { sendEmail } from "@/lib/email";
import { CONTACT_RATE_LIMIT, clientIp, contactFieldErrors, contactSchema, subjectLabel } from "@/lib/contact";

const ACCEPTED = { message: "Merci, votre message a bien été envoyé." };

function hashIp(ip: string | null): string | null {
  return ip ? createHash("sha256").update(`${process.env.JWT_SECRET}:${ip}`).digest("hex") : null;
}

const escapeHtml = (text: string) =>
  text.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  if (body && typeof body === "object" && "website" in body && body.website) {
    return NextResponse.json(ACCEPTED, { status: 201 });
  }

  const parsed = contactSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Certains champs sont invalides.", fields: contactFieldErrors(parsed.error) },
      { status: 400 }
    );
  }

  const ipHash = hashIp(clientIp(request.headers));
  if (ipHash) {
    const since = new Date(Date.now() - CONTACT_RATE_LIMIT.windowMinutes * 60_000);
    const recent = await prisma.contactMessage.count({ where: { ipHash, createdAt: { gte: since } } });
    if (recent >= CONTACT_RATE_LIMIT.max) {
      return NextResponse.json(
        { error: `Trop de messages envoyés. Réessayez dans ${CONTACT_RATE_LIMIT.windowMinutes} minutes.` },
        { status: 429 }
      );
    }
  }

  const userId = getUserFromRequest(request)?.userId;
  const profile = userId ? await prisma.profile.findUnique({ where: { userId }, select: { id: true } }) : null;
  const { subject, name, email, message } = parsed.data;

  const saved = await prisma.contactMessage.create({
    data: { subject, name, email, message, ipHash, profileId: profile?.id, consentAt: new Date() },
  });

  const recipients = await prisma.profile.findMany({
    where: { role: { in: ["administrateur", "membre_bureau"] } },
    select: { id: true },
  });
  if (recipients.length > 0) {
    await prisma.notification.createMany({
      data: recipients.map((r) => ({
        userId: r.id,
        title: `Message de contact : ${subjectLabel(subject)}`,
        message: `${name} (${email}) : ${message.slice(0, 300)}${message.length > 300 ? "…" : ""}`,
        type: "message",
        relatedEntityId: saved.id,
        relatedEntityType: "contact_message",
      })),
    });
  }

  await sendEmail({
    to: CONTACT_EMAIL,
    subject: `[Contact 2A] ${subjectLabel(subject)} – ${name}`,
    text: `De : ${name} <${email}>\nSujet : ${subjectLabel(subject)}\n\n${message}`,
    html: `<p><strong>De :</strong> ${escapeHtml(name)} &lt;${escapeHtml(email)}&gt;<br/><strong>Sujet :</strong> ${escapeHtml(subjectLabel(subject))}</p><p style="white-space:pre-wrap">${escapeHtml(message)}</p>`,
  }).catch((error) => console.error("Notification e-mail du message de contact impossible :", error));

  return NextResponse.json(ACCEPTED, { status: 201 });
}

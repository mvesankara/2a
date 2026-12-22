import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireReviewerApi } from "@/lib/membership-admin";
import { decideReview, displayName, reviewActionSchema, reviewMessage, type MemberStatus } from "@/lib/membership-review";
import { sendEmail } from "@/lib/email";

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

// PATCH /api/admin/members/:id — valider, refuser, rouvrir une demande ou changer le rôle d'un membre.
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return requireReviewerApi(request, async (reviewer) => {
    const { id } = await params;
    const body = await request.json().catch(() => null);
    const parsed = reviewActionSchema.safeParse(body);
    if (!parsed.success) {
      const first = parsed.error.issues[0];
      const message = first?.code === "invalid_union_discriminator" ? "Action inconnue." : first?.message ?? "Données invalides";
      return NextResponse.json({ error: message, field: first?.path[0] }, { status: 400 });
    }
    const action = parsed.data;

    const target = await prisma.profile.findUnique({
      where: { id },
      select: { id: true, role: true, status: true, email: true, firstName: true, lastName: true, fullName: true, updatedAt: true },
    });
    if (!target) return NextResponse.json({ error: "Membre introuvable" }, { status: 404 });

    const decision = decideReview(
      { profileId: reviewer.profileId, role: reviewer.role },
      { id: target.id, role: target.role, status: target.status as MemberStatus },
      action,
    );
    if ("error" in decision) return NextResponse.json({ error: decision.error }, { status: decision.status });

    // Verrou optimiste : si un autre examinateur a modifié le profil entre-temps, on n'écrase rien.
    const result = await prisma.profile.updateMany({
      where: { id: target.id, updatedAt: target.updatedAt },
      data: {
        status: decision.data.status,
        role: decision.data.role,
        rejectionReason: decision.data.rejectionReason,
        reviewedAt: action.action === "reopen" ? null : new Date(),
        reviewedById: action.action === "reopen" ? null : reviewer.profileId,
      },
    });
    if (result.count === 0) {
      return NextResponse.json({ error: "Ce dossier vient d'être modifié par quelqu'un d'autre. Rechargez la liste." }, { status: 409 });
    }

    const msg = reviewMessage(action.action, decision.data);
    if (msg) {
      await prisma.notification.create({
        data: {
          userId: target.id,
          title: msg.title,
          message: msg.message,
          type: "membership",
          isImportant: true,
          relatedEntityId: target.id,
          relatedEntityType: "membership",
        },
      });
      if (target.email) {
        const name = displayName(target);
        try {
          await sendEmail({
            to: target.email,
            subject: `${msg.title} – 2A Acteurs de l'Avenir`,
            text: `Bonjour ${name},\n\n${msg.message}\n\nL'équipe 2A – Acteurs de l'Avenir`,
            html: `<p>Bonjour ${escapeHtml(name)},</p><p>${escapeHtml(msg.message)}</p><p>L'équipe 2A – Acteurs de l'Avenir</p>`,
          });
        } catch (err) {
          // La décision est enregistrée et notifiée dans l'application même si l'e-mail échoue.
          console.error("[admin/members] e-mail non envoyé :", err);
        }
      }
    }

    return NextResponse.json({ id: target.id, ...decision.data });
  });
}

import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import prisma from "@/lib/prisma";
import { getUserFromRequest } from "@/lib/auth-middleware";
import { clientIp } from "@/lib/contact";
import { hashIp } from "@/lib/ip-hash";
import { sendEmail } from "@/lib/email";
import { MEMBERSHIP_REVIEWER_ROLES } from "@/lib/membership-review";
import {
  DONATION_METHOD_LABELS, DONATION_RATE_LIMIT, donationFieldErrors, donationSchema, formatEuros, isMethodAvailable,
} from "@/lib/donations";
import { bankDetailsFromEnv, generateDonationReference } from "@/lib/donations-server";

const escapeHtml = (text: string) =>
  text.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

// POST /api/donations — enregistre une promesse de don et renvoie les instructions de versement.
export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  // Pot de miel : un robot qui remplit le champ caché reçoit une réponse neutre, rien n'est enregistré.
  if (body && typeof body === "object" && "website" in body && body.website) {
    return NextResponse.json({ reference: "DON-00000000" }, { status: 201 });
  }

  const parsed = donationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Certains champs sont invalides.", fields: donationFieldErrors(parsed.error) },
      { status: 400 },
    );
  }
  const d = parsed.data;

  if (!isMethodAvailable(d.method)) {
    return NextResponse.json(
      { error: `Le paiement par ${DONATION_METHOD_LABELS[d.method].toLowerCase()} n'est pas encore disponible. Choisissez le virement bancaire.`, fields: { method: "Mode de paiement indisponible." } },
      { status: 400 },
    );
  }

  const ipHash = hashIp(clientIp(request.headers));
  if (ipHash) {
    const since = new Date(Date.now() - DONATION_RATE_LIMIT.windowMinutes * 60_000);
    const recent = await prisma.donation.count({ where: { ipHash, createdAt: { gte: since } } });
    if (recent >= DONATION_RATE_LIMIT.max) {
      return NextResponse.json(
        { error: `Trop de dons enregistrés depuis cette connexion. Réessayez dans ${DONATION_RATE_LIMIT.windowMinutes} minutes.` },
        { status: 429 },
      );
    }
  }

  const userId = getUserFromRequest(request)?.userId;
  const profile = userId ? await prisma.profile.findUnique({ where: { userId }, select: { id: true } }) : null;

  // La référence est unique en base : en cas de collision (très improbable), on en tire une autre.
  let donation = null;
  for (let attempt = 0; attempt < 3 && !donation; attempt++) {
    try {
      donation = await prisma.donation.create({
        data: {
          reference: generateDonationReference(),
          amountCents: d.amountCents,
          frequency: d.frequency,
          method: d.method,
          donorName: d.name,
          donorEmail: d.email,
          wantsReceipt: d.wantsReceipt,
          receiptAddress: d.receiptAddress || null,
          profileId: profile?.id ?? null,
          ipHash,
          consentAt: new Date(),
        },
      });
    } catch (err) {
      if (!(err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002")) throw err;
    }
  }
  if (!donation) return NextResponse.json({ error: "Enregistrement impossible, réessayez." }, { status: 500 });

  const amount = formatEuros(donation.amountCents);
  const monthly = donation.frequency === "mensuel";
  const bank = bankDetailsFromEnv();

  // Le bureau est prévenu pour rapprocher le virement de la promesse.
  try {
    const reviewers = await prisma.profile.findMany({
      where: { role: { in: [...MEMBERSHIP_REVIEWER_ROLES] }, status: "approved" },
      select: { id: true },
    });
    if (reviewers.length > 0) {
      await prisma.notification.createMany({
        data: reviewers.map((r) => ({
          userId: r.id,
          title: `Nouvelle promesse de don : ${amount}${monthly ? " / mois" : ""}`,
          message: `${d.name} (${d.email}) — ${DONATION_METHOD_LABELS[d.method]}, référence ${donation.reference}${d.wantsReceipt ? ", reçu fiscal demandé" : ""}.`,
          type: "payment",
          relatedEntityId: donation.id,
          relatedEntityType: "donation",
        })),
      });
    }
  } catch (err) {
    console.error("[donations] notification du bureau impossible :", err);
  }

  const bankText = bank
    ? `Titulaire : ${bank.holder}\nIBAN : ${bank.iban}${bank.bic ? `\nBIC : ${bank.bic}` : ""}`
    : "Nos coordonnées bancaires vous seront communiquées par e-mail sous 48 h.";
  const text = [
    `Bonjour ${d.name},`,
    "",
    `Merci pour votre ${monthly ? "don mensuel" : "don"} de ${amount} à 2A – Acteurs de l'Avenir.`,
    `Pour le finaliser, effectuez ${monthly ? "un virement permanent mensuel" : "un virement"} en indiquant la référence ${donation.reference} dans le libellé.`,
    "",
    bankText,
    "",
    d.wantsReceipt ? "Votre reçu fiscal vous sera envoyé dès réception du versement." : "",
    "L'équipe 2A – Acteurs de l'Avenir",
  ].join("\n");
  let emailSent = true;
  await sendEmail({
    to: d.email,
    subject: `Votre don de ${amount} – référence ${donation.reference}`,
    text,
    html: `<p>${escapeHtml(text).replace(/\n/g, "<br/>")}</p>`,
  }).catch((err) => {
    emailSent = false;
    console.error("[donations] e-mail de confirmation impossible :", err);
  });

  return NextResponse.json(
    {
      reference: donation.reference,
      amountCents: donation.amountCents,
      frequency: donation.frequency,
      method: donation.method,
      email: donation.donorEmail,
      wantsReceipt: donation.wantsReceipt,
      bank,
      emailSent,
    },
    { status: 201 },
  );
}

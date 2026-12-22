/**
 * Amorçage : valide un compte et lui donne le rôle administrateur.
 * Sert à créer le tout premier administrateur (personne ne peut encore valider dans l'interface).
 *
 *   npm run admin:promote -- prenom.nom@exemple.org
 */
import { PrismaClient } from "@prisma/client";

const email = process.argv[2]?.trim().toLowerCase();
if (!email || !email.includes("@")) {
  console.error("Usage : npm run admin:promote -- <email>");
  process.exit(1);
}

const prisma = new PrismaClient();

async function main() {
  const user = await prisma.user.findUnique({ where: { email }, select: { profile: { select: { id: true, role: true, status: true } } } });
  if (!user?.profile) {
    console.error(`Aucun compte avec un profil pour ${email}.`);
    process.exit(1);
  }
  await prisma.profile.update({
    where: { id: user.profile.id },
    data: { role: "administrateur", status: "approved", reviewedAt: new Date(), rejectionReason: null },
  });
  console.log(`${email} : ${user.profile.role ?? "sans rôle"}/${user.profile.status} → administrateur/approved`);
}

main().finally(() => prisma.$disconnect());

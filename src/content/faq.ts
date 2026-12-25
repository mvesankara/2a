import type { FaqItem } from "@/lib/faq";

/**
 * Contenu de la FAQ, dans l'ordre d'affichage de « Toutes les questions ».
 * Les sept premières sont les plus demandées ; le filtre par catégorie conserve cet ordre.
 *
 * Les réponses décrivent le fonctionnement réel du site : les mettre à jour quand une fonctionnalité change
 * (paiement en ligne, préférences de notification…).
 */
export const FAQ_ITEMS: FaqItem[] = [
  {
    id: "qu-est-ce-que-2a",
    category: "adhesion",
    icon: "users",
    question: "Qu'est-ce que 2A – Acteurs de l'Avenir ?",
    answer:
      "2A est une association d'engagement, de formation et de projets concrets, qui vise à développer les compétences, l'entraide et l'impact positif au sein des personnes, des familles et des communautés.\n\nElle agit en France, depuis Lyon, et au Gabon, depuis Libreville. Pour en savoir plus, consultez la page [À propos](/a-propos).",
  },
  {
    id: "comment-adherer",
    category: "adhesion",
    icon: "user-plus",
    question: "Comment adhérer à l'association ?",
    answer:
      "Remplissez le formulaire [Devenir membre](/devenir-membre) : vos informations personnelles, le type d'adhésion souhaité, des documents facultatifs (photo, pièce d'identité), puis un récapitulatif à valider.\n\nVotre demande est ensuite examinée par le bureau. Vous êtes prévenu par notification et par e-mail dès qu'une décision est prise.",
  },
  {
    id: "adhesion-payante",
    category: "cotisations",
    icon: "coins",
    question: "L'adhésion est-elle payante ?",
    answer:
      "L'adhésion en tant qu'adhérent actif donne lieu à une cotisation annuelle de 5 000 FCFA. Elle se règle une fois votre adhésion validée, par virement ou en espèces : le bureau vous transmet les instructions.\n\nL'adhésion en tant que sympathisant est libre et gratuite.",
  },
  {
    id: "participer-projet",
    category: "projets",
    icon: "rocket",
    question: "Comment puis-je participer à un projet ?",
    answer:
      "Les projets sont réservés aux membres. Une fois votre adhésion validée, parcourez les projets depuis votre espace membre et signalez votre intérêt à l'équipe du projet ou au bureau : le responsable du projet peut alors vous inviter.\n\nVos invitations et les projets auxquels vous contribuez apparaissent dans la rubrique « Mes participations ». Vous pouvez aussi découvrir les projets en cours sur la page [Nos projets](/projets).",
  },
  {
    id: "faire-un-don",
    category: "cotisations",
    icon: "heart",
    question: "Comment faire un don et à quoi sert-il ?",
    answer:
      "Rendez-vous sur la page [Faire un don](/don), choisissez un montant, ponctuel ou mensuel, puis laissez-vous guider. Le don se fait aujourd'hui par virement bancaire, avec une référence à indiquer dans le libellé ; le paiement par carte et PayPal arrivera prochainement.\n\nVos dons financent directement nos projets de formation, d'entraide, d'insertion et de développement local.",
  },
  {
    id: "qui-participe-evenements",
    category: "evenements",
    icon: "calendar",
    question: "Qui peut participer à vos événements ?",
    answer:
      "Certains événements sont ouverts à tous, d'autres sont réservés aux membres de l'association. Chaque événement précise son public, son lieu et, le cas échéant, le nombre de places disponibles.\n\nL'inscription se fait depuis votre espace membre, rubrique « Événements ».",
  },
  {
    id: "utiliser-espace-membre",
    category: "plateforme",
    icon: "laptop",
    question: "Comment utiliser mon espace membre ?",
    answer:
      "[Connectez-vous](/login), puis cliquez sur « Tableau de bord » en haut de page. Le menu de gauche donne accès à votre espace personnel, aux projets, à vos tâches, aux événements, à vos participations, aux messages, aux paiements et à vos documents.\n\nLe tableau de bord résume votre activité : prochaines tâches, projets en cours et dernières notifications.",
  },

  // ─── Adhésion & compte ───────────────────────────────────────────────────
  {
    id: "adherent-ou-sympathisant",
    category: "adhesion",
    icon: "handshake",
    question: "Quelle différence entre adhérent et sympathisant ?",
    answer:
      "L'adhérent actif s'engage dans la vie de l'association : il participe aux projets et aux décisions, vote en assemblée et accède aux formations.\n\nLe sympathisant soutient l'association à son rythme, sans engagement formel : il reçoit les actualités et les invitations aux événements. Le rôle définitif est confirmé par le bureau lors de la validation.",
  },
  {
    id: "delai-validation",
    category: "adhesion",
    icon: "clock",
    question: "Combien de temps prend la validation de mon adhésion ?",
    answer:
      "Le bureau examine les demandes dans leur ordre d'arrivée. Vous recevez une notification et un e-mail dès que votre adhésion est validée.\n\nSi votre demande n'est pas retenue, le motif vous est communiqué. Pour toute question sur une demande en cours, [contactez-nous](/contact?objet=adhesion).",
  },
  {
    id: "mot-de-passe-oublie",
    category: "adhesion",
    icon: "key",
    question: "J'ai oublié mon mot de passe, que faire ?",
    answer:
      "Sur la page de connexion, utilisez le lien « Mot de passe oublié » ou rendez-vous directement sur [cette page](/mot-de-passe-oublie). Saisissez votre adresse e-mail : vous recevrez un lien pour choisir un nouveau mot de passe.",
  },

  // ─── Participation & bénévolat ───────────────────────────────────────────
  {
    id: "devenir-benevole",
    category: "participation",
    icon: "handshake",
    question: "Comment devenir bénévole ?",
    answer:
      "Commencez par [devenir membre](/devenir-membre). Une fois votre adhésion validée, vous pouvez rejoindre des projets et vous inscrire aux événements depuis votre espace membre.\n\nVous souhaitez aider ponctuellement sans adhérer ? [Écrivez-nous](/contact?objet=question) en précisant vos disponibilités.",
  },
  {
    id: "competences-requises",
    category: "participation",
    icon: "lightbulb",
    question: "Faut-il des compétences particulières pour s'engager ?",
    answer:
      "Non. Chacun peut contribuer selon ses envies et ses disponibilités. Indiquez vos compétences dans votre espace personnel : elles aident les responsables de projets à vous proposer des missions adaptées.",
  },
  {
    id: "france-et-gabon",
    category: "participation",
    icon: "map",
    question: "Puis-je m'engager depuis la France ou le Gabon ?",
    answer:
      "Oui. L'association est présente à Lyon et à Libreville. Chaque projet et chaque événement indique sa ville : vous pouvez choisir ceux qui vous concernent.",
  },
  {
    id: "proposer-projet",
    category: "participation",
    icon: "lightbulb",
    question: "Puis-je proposer une idée de projet ?",
    answer:
      "Oui. Les membres peuvent proposer un projet depuis leur espace, rubrique « Projets ». Vous n'êtes pas encore membre ? Présentez votre idée via le [formulaire de contact](/contact?objet=projet).",
  },

  // ─── Cotisations & dons ──────────────────────────────────────────────────
  {
    id: "recu-fiscal",
    category: "cotisations",
    icon: "receipt",
    question: "Puis-je obtenir un reçu fiscal ?",
    answer:
      "Oui, sur demande. Cochez « Je souhaite recevoir un reçu fiscal » lors de votre don et indiquez votre adresse postale : le reçu vous est adressé dès réception du versement.",
  },
  {
    id: "don-mensuel",
    category: "cotisations",
    icon: "calendar",
    question: "Puis-je faire un don mensuel ?",
    answer:
      "Oui. Choisissez « Don mensuel » sur la page [Faire un don](/don) : vous recevez une référence à indiquer dans un virement permanent auprès de votre banque. Vous pouvez l'arrêter à tout moment depuis votre banque.",
  },

  // ─── Projets & activités ─────────────────────────────────────────────────
  {
    id: "types-de-projets",
    category: "projets",
    icon: "folder",
    question: "Quels types de projets menez-vous ?",
    answer:
      "Nos actions s'organisent autour de trois axes : la formation et le développement des compétences, les projets communautaires, et l'entraide et le développement local. Éducation, santé, environnement, insertion des jeunes ou autonomisation des femmes en sont quelques exemples.",
  },
  {
    id: "suivre-avancement",
    category: "projets",
    icon: "chart",
    question: "Comment suivre l'avancement des projets ?",
    answer:
      "La page [Nos projets](/projets) présente chaque projet avec son état d'avancement. Les membres de l'équipe d'un projet en suivent le détail depuis leur espace : tâches, membres et indicateurs.",
  },
  {
    id: "lieux-des-projets",
    category: "projets",
    icon: "map",
    question: "Où se déroulent les projets ?",
    answer:
      "Nos projets sont menés en France et au Gabon. La ville de chaque projet est indiquée sur sa fiche, dans la page [Nos projets](/projets).",
  },

  // ─── Événements ──────────────────────────────────────────────────────────
  {
    id: "s-inscrire-evenement",
    category: "evenements",
    icon: "calendar",
    question: "Comment m'inscrire à un événement ?",
    answer:
      "Depuis votre espace membre, ouvrez la rubrique « Événements », choisissez un événement et cliquez sur « S'inscrire ». Vos inscriptions apparaissent ensuite dans « Mes participations ».",
  },
  {
    id: "etre-informe",
    category: "evenements",
    icon: "bell",
    question: "Comment être informé des prochains événements ?",
    answer:
      "Inscrivez-vous à notre newsletter depuis la page d'accueil ou la page [Actualités](/actualites). Les membres reçoivent aussi une notification dans leur espace.",
  },

  // ─── Utilisation de la plateforme ────────────────────────────────────────
  {
    id: "modifier-informations",
    category: "plateforme",
    icon: "user-plus",
    question: "Comment modifier mes informations personnelles ?",
    answer:
      "Dans votre espace membre, ouvrez « Espace personnel » pour mettre à jour votre profil, vos compétences et votre photo. La rubrique « Paramètres » permet de changer votre mot de passe et vos préférences.",
  },
  {
    id: "donnees-protegees",
    category: "plateforme",
    icon: "shield",
    question: "Mes données sont-elles protégées ?",
    answer:
      "Oui. Les mots de passe sont chiffrés, les pièces d'identité ne sont consultables que par vous et par le bureau, et nous ne conservons pas votre adresse IP en clair. Vos données servent uniquement à la vie de l'association.\n\nPour exercer vos droits d'accès ou de suppression, [contactez-nous](/contact?objet=question).",
  },
  {
    id: "gerer-notifications",
    category: "plateforme",
    icon: "bell",
    question: "Comment gérer mes notifications ?",
    answer:
      "Retrouvez toutes vos notifications dans la rubrique « Notifications » de votre espace : vous pouvez les marquer comme lues, les signaler comme importantes ou les supprimer. Le réglage détaillé des préférences arrivera prochainement.",
  },
];

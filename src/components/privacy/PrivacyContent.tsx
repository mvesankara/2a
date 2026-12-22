import Link from "next/link";
import { CalendarDays, Database, Info, Lock, Mail, Target, UserRoundCheck, UsersRound } from "lucide-react";
import { ASSOCIATION_LOCATIONS, CONTACT_EMAIL } from "@/lib/association";
import { PRIVACY_UPDATED_AT } from "@/content/privacy";
import { CheckList, DataTable, PrivacySection, SectionHeading } from "./PrivacyBlocks";

/**
 * Texte de la politique de confidentialité.
 * Il décrit les traitements réellement effectués par l'application : le mettre à jour à chaque nouvelle
 * collecte de données (et changer PRIVACY_UPDATED_AT dans src/content/privacy.ts).
 */

const SUMMARY = [
  { Icon: UsersRound, title: "Quelles données\u00a0?", text: "Données d'inscription, profil, participation, paiement, contact, etc.", tint: "bg-[#E8F3F1]", icon: "text-primary" },
  { Icon: Target, title: "Pourquoi\u00a0?", text: "Gérer les adhésions, activités, projets, communications.", tint: "bg-sky-50", icon: "text-primary" },
  { Icon: Lock, title: "Comment\u00a0?", text: "De manière sécurisée, confidentielle et limitée au nécessaire.", tint: "bg-amber-50", icon: "text-accent" },
  { Icon: Database, title: "Combien de temps\u00a0?", text: "Le temps nécessaire aux finalités prévues (voir section 5).", tint: "bg-indigo-50", icon: "text-primary" },
  { Icon: UserRoundCheck, title: "Quels droits\u00a0?", text: "Accès, rectification, suppression, opposition, portabilité.", tint: "bg-[#E8F3F1]", icon: "text-primary" },
];

const updatedLabel = new Date(`${PRIVACY_UPDATED_AT}T12:00:00Z`).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const cities = ASSOCIATION_LOCATIONS.map((l) => `${l.city} (${l.country})`).join(" et ");

const inlineLink = "font-semibold text-primary underline underline-offset-2 hover:text-primary-light";

export default function PrivacyContent() {
  return (
    <div className="min-w-0 space-y-9">
      {/* Bandeau d'information */}
      <div className="flex flex-col gap-4 rounded-2xl bg-[#EEF3F8] px-5 py-4 sm:flex-row sm:items-center">
        <div className="flex flex-1 items-start gap-4">
          <Info size={32} strokeWidth={1.75} className="flex-shrink-0 text-primary" aria-hidden="true" />
          <p className="text-[15px] text-gray-900">
            Cette politique explique de manière claire et transparente comment l&apos;association 2A – Acteurs de l&apos;Avenir
            traite vos données personnelles, conformément au Règlement Général sur la Protection des Données (RGPD).
          </p>
        </div>
        <div className="flex items-center gap-3 border-gray-300 sm:border-l sm:pl-5">
          <CalendarDays size={30} strokeWidth={1.75} className="flex-shrink-0 text-primary" aria-hidden="true" />
          <p className="text-[15px] text-gray-900">
            Dernière mise à jour :<br />
            <time dateTime={PRIVACY_UPDATED_AT}>{updatedLabel}</time>
          </p>
        </div>
      </div>

      <PrivacySection id="introduction">
        <p>
          2A – Acteurs de l&apos;Avenir s&apos;engage à protéger la vie privée de ses membres, partenaires et visiteurs. Cette
          politique de confidentialité décrit quelles données nous collectons, pour quelles raisons, comment elles sont utilisées,
          conservées et quels sont vos droits.
        </p>
        <p>
          Le responsable du traitement est l&apos;association 2A – Acteurs de l&apos;Avenir, présente à {cities}, joignable à
          l&apos;adresse <a href={`mailto:${CONTACT_EMAIL}`} className={inlineLink}>{CONTACT_EMAIL}</a>.
        </p>
      </PrivacySection>

      <section aria-labelledby="resume-title">
        <SectionHeading id="resume">En résumé</SectionHeading>
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
          {SUMMARY.map(({ Icon, title, text, tint, icon }) => (
            <li key={title} className={`flex flex-col items-center rounded-2xl px-4 py-5 text-center ${tint}`}>
              <Icon size={52} strokeWidth={1.6} className={icon} aria-hidden="true" />
              <h3 className="mt-3 text-[17px] font-bold text-gray-900">{title}</h3>
              <p className="mt-1 text-[15px] leading-snug text-gray-800">{text}</p>
            </li>
          ))}
        </ul>
      </section>

      <PrivacySection id="donnees-collectees">
        <p>Nous pouvons collecter les catégories de données suivantes, selon votre utilisation de la plateforme :</p>
        <CheckList
          columns={2}
          items={[
            { label: "Données d'identité", text: "nom, prénom, date de naissance, genre, photo de profil (facultative)." },
            { label: "Données de participation", text: "inscriptions aux événements, projets, tâches, messages échangés et documents déposés sur la plateforme." },
            { label: "Données de contact", text: "e-mail, téléphone, adresse postale." },
            { label: "Données de paiement", text: "cotisations et dons (montant, date, référence). Pour une carte enregistrée : uniquement son type, ses 4 derniers chiffres et sa date d'expiration — jamais le numéro complet ni le cryptogramme." },
            { label: "Données liées à votre adhésion", text: "type d'adhésion, statut, rôle, motivation, pièce d'identité (facultative), décision du bureau." },
            { label: "Formulaires publics", text: "messages de contact, promesses de don (nom, e-mail, adresse si reçu fiscal), e-mail d'inscription à la newsletter." },
            { label: "Données de profil", text: "profession, compétences, présentation (facultatives)." },
            { label: "Données techniques", text: "empreinte chiffrée de votre adresse IP (jamais l'adresse en clair) et cookie de connexion (voir section 9)." },
          ]}
        />
      </PrivacySection>

      <PrivacySection id="finalites">
        <p>Vos données sont utilisées uniquement pour :</p>
        <CheckList
          items={[
            { text: "examiner votre demande d'adhésion, gérer votre compte et votre statut de membre ;" },
            { text: "organiser la vie de l'association : projets, tâches, événements, messagerie entre membres, partage de documents ;" },
            { text: "gérer les cotisations et les dons, et établir les reçus fiscaux demandés ;" },
            { text: "répondre à vos messages et vous envoyer les notifications liées à votre activité ;" },
            { text: "vous adresser la newsletter si vous vous y êtes inscrit ;" },
            { text: "assurer la sécurité de la plateforme (lutte contre le spam et les abus) ;" },
            { text: "respecter nos obligations légales, notamment comptables." },
          ]}
        />
        <p>Nous ne vendons ni ne louons vos données, et nous ne les utilisons pas à des fins publicitaires.</p>
      </PrivacySection>

      <PrivacySection id="base-legale">
        <p>Chaque traitement repose sur l&apos;une des bases prévues par l&apos;article 6 du RGPD :</p>
        <DataTable
          caption="Base légale de chaque traitement"
          headers={["Traitement", "Base légale"]}
          rows={[
            ["Adhésion, compte membre, participation aux activités", "Exécution du contrat d'adhésion (art. 6.1.b)"],
            ["Newsletter, pièce d'identité facultative, formulaires de contact et de don", "Votre consentement, que vous pouvez retirer à tout moment (art. 6.1.a)"],
            ["Comptabilité, conservation des dons et reçus fiscaux", "Obligation légale (art. 6.1.c)"],
            ["Sécurité de la plateforme, prévention des abus", "Intérêt légitime de l'association (art. 6.1.f)"],
          ]}
        />
      </PrivacySection>

      <PrivacySection id="conservation">
        <p>Nous conservons vos données le temps nécessaire aux finalités prévues, puis nous les supprimons ou les anonymisons :</p>
        <DataTable
          caption="Durées de conservation"
          headers={["Données", "Durée de conservation"]}
          rows={[
            ["Compte et dossier de membre", "Pendant l'adhésion, puis 3 ans après sa fin ou après votre dernier contact"],
            ["Demande d'adhésion refusée", "1 an après la décision"],
            ["Pièce d'identité", "Le temps de l'examen de votre demande d'adhésion, puis suppression"],
            ["Messages de contact", "3 ans après le dernier échange"],
            ["Dons et cotisations reçus", "10 ans (durée de conservation des pièces comptables)"],
            ["Promesse de don non suivie d'un versement", "1 an"],
            ["Inscription à la newsletter", "Jusqu'à votre désinscription"],
            ["Empreinte chiffrée de l'adresse IP", "Avec le message ou la promesse de don auxquels elle se rattache"],
            ["Cookie de connexion", "24 heures, ou 30 jours si vous cochez « Se souvenir de moi »"],
          ]}
        />
      </PrivacySection>

      <PrivacySection id="partage">
        <p>Vos données ne sont accessibles qu&apos;aux personnes qui en ont besoin :</p>
        <CheckList
          items={[
            { label: "Le bureau et les administrateurs", text: "examinent les demandes d'adhésion (y compris la pièce d'identité), les messages de contact et les dons." },
            { label: "Les autres membres", text: "voient seulement votre nom, votre photo et votre rôle dans les projets, les événements et la messagerie auxquels vous participez." },
            { label: "Nos prestataires techniques", text: "l'hébergeur du site et de la base de données, et le service d'envoi d'e-mails, qui agissent uniquement sur nos instructions." },
          ]}
        />
        <p>
          L&apos;association étant présente en France et au Gabon, certains membres du bureau accèdent aux données depuis le Gabon,
          hors de l&apos;Union européenne. Ces accès sont limités aux personnes habilitées et protégés par les mesures décrites
          à la section 7.
        </p>
      </PrivacySection>

      <PrivacySection id="securite">
        <CheckList
          items={[
            { text: "Connexion chiffrée (HTTPS) entre votre navigateur et la plateforme." },
            { text: "Mots de passe stockés sous forme chiffrée irréversible : personne, pas même l'association, ne peut les lire." },
            { text: "Accès aux données selon le rôle de chacun (membre, bureau, administrateur)." },
            { text: "Pièces d'identité stockées hors de l'espace public du site, consultables uniquement par vous et par le bureau." },
            { text: "Adresses IP jamais conservées en clair ; limitation du nombre d'envois pour bloquer les abus." },
            { text: "Aucun numéro de carte bancaire complet n'est collecté ni stocké." },
          ]}
        />
      </PrivacySection>

      <PrivacySection id="droits">
        <p>Conformément au RGPD, vous disposez des droits suivants sur vos données :</p>
        <CheckList
          columns={2}
          items={[
            { label: "Accès", text: "obtenir une copie de vos données." },
            { label: "Rectification", text: "corriger des données inexactes, directement depuis votre espace personnel." },
            { label: "Effacement", text: "demander la suppression de vos données, sous réserve de nos obligations légales." },
            { label: "Opposition", text: "vous opposer à un traitement fondé sur notre intérêt légitime." },
            { label: "Limitation", text: "demander le gel temporaire d'un traitement." },
            { label: "Portabilité", text: "recevoir vos données dans un format réutilisable." },
            { label: "Retrait du consentement", text: "à tout moment, par exemple pour la newsletter." },
            { label: "Directives post-mortem", text: "définir le sort de vos données après votre décès." },
          ]}
        />
        <p>
          Pour exercer ces droits, utilisez le <Link href="/contact?objet=donnees" className={inlineLink}>formulaire de contact</Link> (objet
          « Données personnelles ») ou écrivez à <a href={`mailto:${CONTACT_EMAIL}`} className={inlineLink}>{CONTACT_EMAIL}</a>.
          Nous vous répondons dans un délai d&apos;un mois ; une preuve d&apos;identité peut vous être demandée.
        </p>
        <p>
          Si vous estimez que vos droits ne sont pas respectés, vous pouvez saisir la CNIL (www.cnil.fr) en France, ou la
          Commission nationale pour la protection des données à caractère personnel (CNPDCP) au Gabon.
        </p>
      </PrivacySection>

      <PrivacySection id="cookies">
        <p>
          La plateforme n&apos;utilise que des traceurs strictement nécessaires à son fonctionnement. Aucun cookie publicitaire ni
          outil de mesure d&apos;audience n&apos;est déposé : c&apos;est pourquoi aucun bandeau de consentement ne vous est demandé.
        </p>
        <DataTable
          caption="Traceurs utilisés"
          headers={["Traceur", "Utilité", "Durée"]}
          rows={[
            ["Cookie « token »", "Vous garder connecté à votre espace membre", "24 heures, ou 30 jours avec « Se souvenir de moi »"],
            ["Stockage local « token »", "Même usage, pour les échanges avec la plateforme", "Jusqu'à la déconnexion"],
            ["Stockage de session « article-vu »", "Ne compter qu'une lecture par article et par visite", "Fermeture de l'onglet"],
          ]}
        />
      </PrivacySection>

      <PrivacySection id="contact">
        <p>Pour toute question sur cette politique ou sur vos données :</p>
        <div className="flex flex-col gap-4 rounded-2xl bg-[#E8F3F1] p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-bold text-gray-900">2A – Acteurs de l&apos;Avenir</p>
            <p className="text-gray-800">{cities}</p>
            <a href={`mailto:${CONTACT_EMAIL}`} className={inlineLink}>{CONTACT_EMAIL}</a>
          </div>
          <Link
            href="/contact?objet=donnees"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-5 py-3 font-bold text-white transition-colors hover:bg-primary-light"
          >
            <Mail size={20} aria-hidden="true" /> Nous écrire
          </Link>
        </div>
      </PrivacySection>
    </div>
  );
}

# 2A • Guide de développement, de livraison et de maintenance

Ce guide propose une organisation pour une personne seule ou une petite équipe. Les commandes sont à lancer à la racine du dépôt, dans Bash. Les numéros, noms de branches et durées sont des exemples. Aucun déploiement automatique n’est présumé.

## 1. Commencer sans perdre le travail actuel

Au 18 décembre 2026, la branche locale `main` pointe sur `d9f4b02`, comme la dernière référence locale de `origin/main`. Des changements sont encore sur le poste, dont neuf migrations Prisma et six fichiers de tests. La version déclarée dans `package.json` est `0.0.0`. Aucun tag local ne permet d’identifier la version en ligne.

**Avant toute synchronisation**, faire une copie privée et chiffrée du travail local, fichiers nouveaux compris. Garder les secrets et les données des membres hors du dépôt. Puis isoler le travail en cours.

```bash
git status --short --untracked-files=all
git diff --stat
git switch -c integration/espace-membre
git status --short --untracked-files=all
```

La création de branche conserve les changements locaux. Seul un commit enregistre les fichiers sélectionnés. Seul un envoi vers un dépôt distant ou une sauvegarde indépendante protège contre la perte du poste.

1. Lire les différences avec `git diff` et ouvrir aussi les fichiers nouveaux, absents de cette commande. Examiner particulièrement le seed, les migrations SQL et les fichiers envoyés par les utilisateurs.
2. Sélectionner les fichiers avec `git add chemin/du/fichier`. Pour les fichiers partagés tels que `src/lib/api.ts`, utiliser `git add -p` pour choisir les blocs. Éviter `git add .` ici.
3. Grouper chaque fonctionnalité avec ses routes, composants, tests et migrations. Si les modules partagent trop de code pour être séparés proprement, conserver un premier instantané cohérent sur la branche d’intégration. Découper les changements suivants en petites demandes de fusion.
4. Vérifier la sélection avant chaque commit.

```bash
git diff --cached --stat
git diff --cached --check
git diff --cached
# Seulement après avoir relu la sélection
git commit -m "feat(espace): intégrer les modules de gestion des membres"
git status --short --untracked-files=all
```

Ne publier la branche qu’après avoir vérifié la confidentialité du dépôt, les fichiers sélectionnés et les éventuels déploiements déclenchés par un push. Utiliser alors `git push -u origin integration/espace-membre`. Vérifier sur GitHub que le commit est présent. Ne jamais utiliser `git reset --hard`, `git clean -fd` ou un push forcé pour résoudre un doute.

**Hygiène à prévoir dans un changement séparé**

- Exclure `*.tsbuildinfo` et les contenus de `public/uploads/`, en préservant les éventuels fichiers de structure. Aujourd’hui, seuls les avatars sont explicitement ignorés parmi les envois. Un PNG est déjà suivi. Vérifier sa nature avant de décider de son retrait.
- Un fichier suivi reste suivi après ajout à `.gitignore`. Pour le cache TypeScript, après sauvegarde, `git rm --cached -- tsconfig.tsbuildinfo` le retire de l’index en conservant la copie locale. Relire le diff avant de valider. Vérifier aussi l’historique si une donnée sensible a été publiée.
- Choisir npm et conserver `package-lock.json`. Vérifier qu’aucun hébergeur n’utilise Bun avant de retirer `bun.lockb`. Fixer une même version Node maintenue et testée localement, en intégration et chez l’hébergeur.
- Documenter les noms des variables dans `.env.example` avec des valeurs factices, en ajoutant notamment `NEXT_PUBLIC_APP_URL`. Garder les vraies valeurs dans un gestionnaire de secrets.

## 2. Séparer code, environnements et données

Une **branche** sert à travailler sur du code. Un **environnement** est une installation de l’application avec sa configuration et ses données. Un **tag** est un repère Git stable sur un commit. Le **journal de déploiement** indique quelle version tourne réellement sur chaque installation.

| Environnement | Code exécuté | Données et services | Utilisateurs |
| --- | --- | --- | --- |
| Développement | Branche de travail, `npm run dev` | PostgreSQL local, fichiers fictifs, e-mails simulés | Développeur |
| Préproduction ou recette | Commit candidat, compilation de production | Base indépendante, stockage séparé, boîte de test, paiements de test si intégrés | Équipe de validation |
| Production | Version approuvée et identifiée | Base réelle, stockage privé durable, services réels | Membres et public |

Créer trois jeux de configuration. Séparer les bases, comptes SQL, clés JWT, domaines, espaces de stockage et accès aux services. Une prévisualisation de branche ne doit jamais pouvoir écrire dans la base réelle. Restreindre l’accès à la recette. Utiliser des données fictives ou anonymisées. Ne jamais copier de pièces d’identité réelles en développement.

Pour 2A, vérifier `DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN` et `NEXT_PUBLIC_APP_URL`. Les variables préfixées `NEXT_PUBLIC_` doivent pouvoir être rendues publiques. Vérifier l’URL des liens dans les e-mails. Si une valeur publique est intégrée à la compilation et change selon la cible, reconstruire le même commit avec les paramètres de la cible et tester ce résultat. Conserver l’identifiant de chaque compilation.

**Point de départ recommandé** — garder une branche permanente `main` prête à livrer et des branches courtes. Faire valider chaque changement en recette. Déclencher la production séparément avec approbation. Vérifier d’abord dans l’hébergeur si une fusion sur `main` publie déjà automatiquement. Si oui, faire la recette avant la fusion jusqu’à la séparation des déploiements. Ne pas réutiliser l’ancienne branche distante `Test` sans examiner son historique.

Une branche permanente `develop` devient utile si plusieurs travaux doivent être intégrés ensemble pendant que `main` reste figée pour une livraison. Elle ajoute des fusions et des risques d’écart. Pour démarrer, une recette liée au commit candidat suffit.

## 3. Développer une évolution au quotidien

Une fois le travail précédent sauvegardé et l’arbre propre, créer une fiche GitHub avec l’objectif, les personnes concernées et la preuve attendue. Exemple pour les notifications — un membre marque une notification comme lue, son compteur diminue et le compte d’un autre membre reste inchangé.

```bash
git switch main
git pull --ff-only origin main
git switch -c fix/compteur-notifications
# Modifier le code et ajouter un test
git diff
git add -p
# Ajouter explicitement tout nouveau fichier pertinent
git diff --cached
git commit -m "fix(notifications): actualiser le compteur après lecture"
git push -u origin fix/compteur-notifications
```

Si `pull --ff-only` échoue, examiner `git log --oneline --graph --all -20` avant toute fusion. Ouvrir une **pull request** (PR), c’est-à-dire une demande de fusion vers `main`. Même seul, relire l’onglet des fichiers modifiés après une pause. Fusionner les petites PR en un commit avec *Squash and merge*. Supprimer la branche après vérification de la fusion.

| Nature du travail | Branche | Exemple de commit |
| --- | --- | --- |
| Fonctionnalité | `feat/export-cotisations` | `feat(paiements): exporter les cotisations en CSV` |
| Correction | `fix/acces-documents` | `fix(documents): vérifier le propriétaire au téléchargement` |
| Entretien | `chore/mise-a-jour-next` | `chore(deps): mettre à jour Next.js` |
| Documentation | `docs/restauration` | `docs: préciser la procédure de restauration` |
| Urgence en ligne | `hotfix/connexion` | `fix(auth): rétablir la connexion des adhérents` |

### Modèle à copier dans une PR

```markdown
## Objectif et fiche liée
## Changements visibles
## Comment reproduire et vérifier
## Rôles concernés et accès refusés testés
## Migration, fichiers, variables et services touchés
## Risques et procédure de retour arrière
- [ ] Aucun secret ni donnée de membre dans le diff ou les captures
- [ ] Tests, typage, analyse statique et compilation réussis
- [ ] Recette validée sur le commit proposé
```

## 4. Automatiser les contrôles

Configurer GitHub Actions pour les PR vers `main` et les changements fusionnés. La CI est le robot qui rejoue les contrôles sur une installation propre. Créer une base PostgreSQL 16 jetable par exécution, injecter uniquement des paramètres factices et donner au robot les droits minimaux de lecture. Les scripts de test actuels doivent être inclus dans le commit avant d’activer ce contrôle.

```bash
# Dans une copie propre avec DATABASE_URL dirigée vers la base jetable
npm ci
npx prisma validate
npx prisma generate
npm run db:deploy
npx prisma migrate status
npm test
npx tsc --noEmit --incremental false
npm run lint
npm run build
```

`npm ci` réinstalle les dépendances à partir du verrou npm. Exécuter la compilation dans une copie distincte du serveur de développement. Le script actuel `next lint` annonce sa dépréciation. Prévoir un passage à la commande ESLint directe, avec comparaison des résultats.

Dans les paramètres GitHub, protéger `main` si la formule du dépôt le permet. Exiger une PR et les contrôles réussis, bloquer les suppressions et les push forcés. Activer les contrôles obligatoires une fois les premiers résultats visibles. Seul, éviter d’imposer une approbation que personne d’autre ne peut donner. À deux, demander une seconde lecture pour les droits, paiements et migrations. Voir la [documentation GitHub sur les branches protégées](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches).

### Recette manuelle minimale

Utiliser deux comptes membres distincts et un administrateur fictif. Tester également une session déconnectée. Les tests de fonctions utilitaires ne couvrent pas à eux seuls ces parcours.

- [ ] Accueil, projets et événements publics accessibles sur téléphone et ordinateur.
- [ ] Adhésion, connexion, déconnexion, lien de réinitialisation reçu, expiration et seconde utilisation refusée.
- [ ] Tableau de bord protégé, actions d’administration refusées au membre ordinaire, y compris via l’API.
- [ ] Projet, tâche, participation et inscription à un événement enregistrés après actualisation.
- [ ] Message et notification reçus par le bon compte. Un tiers ne peut pas les consulter.
- [ ] Document privé accessible au compte autorisé, refusé au second membre et au visiteur même avec l’URL directe. Le fichier reste disponible après redéploiement.
- [ ] Historique des paiements isolé par compte. Si un prestataire est connecté, tester succès, échec et répétition de la confirmation en mode test.
- [ ] Aucun secret, jeton, document ou détail personnel dans les journaux de production.

## 5. Gérer PostgreSQL et Prisma

En développement, vérifier la cible effective de la connexion avant chaque commande. Le projet utilise PostgreSQL 16 dans Docker avec le port hôte 5433. Les commandes du dépôt supposent un environnement Docker Linux. Ne pas accepter une proposition de réinitialisation si la base contient des données à conserver.

```bash
# Uniquement sur la base de développement
npm run db:up
npx prisma migrate status
# Après une modification de prisma/schema.prisma
npx prisma migrate dev --name ajouter_reference_paiement --create-only
# Lire le SQL, notamment les DROP, contraintes et conversions
npx prisma migrate dev
npx prisma generate
```

Versionner le schéma et les nouveaux dossiers de migration ensemble. Ne jamais réécrire une migration déjà appliquée dans un environnement partagé. Corriger par une nouvelle migration. En recette et en production, exécuter `npm run db:deploy` une seule fois par livraison, puis `npx prisma migrate status`. Réserver `migrate dev`, `migrate reset`, `db push` et les données de démonstration aux bases de développement appropriées. Voir le [guide Prisma sur les migrations](https://www.prisma.io/docs/orm/prisma-migrate/workflows/development-and-production).

**Exemple pour renommer une colonne sans interrompre le service**

1. Ajouter la nouvelle colonne facultative en gardant l’ancienne.
2. Déployer une version qui écrit dans les deux colonnes et sait lire les anciennes lignes.
3. Recopier les anciennes valeurs par lots. Comparer les résultats et contrôler les lignes manquantes.
4. Basculer les lectures, puis arrêter les écritures anciennes lorsque toutes les instances sont compatibles.
5. Supprimer l’ancienne colonne dans une livraison ultérieure, après expiration du délai de retour arrière.

Tester deux scénarios sur PostgreSQL 16 avant de livrer — installation vide et mise à niveau depuis la dernière version en ligne avec des données représentatives anonymisées. Mesurer la durée, vérifier les comptes de lignes, les relations et les droits. Si une migration échoue, arrêter le déploiement, conserver les journaux et examiner l’état réel avant toute nouvelle tentative.

## 6. Numéroter et publier une version

Pour 2A, adopter la convention **MAJEURE.MINEURE.CORRECTIF**, inspirée du [versionnement sémantique](https://semver.org/lang/fr/). Définir comme contrat les API utilisées par les clients, les formats d’échange et les comportements sur lesquels les membres comptent.

| Situation | Exemple |
| --- | --- |
| Première version de recette avant ouverture | `v0.1.0-rc.1` |
| Première version stable officiellement prise en charge | `v1.0.0` |
| Correction compatible du compteur | `v1.0.1` |
| Ajout compatible de l’export des cotisations | `v1.1.0` |
| Rupture de compatibilité de l’API sans ancienne interface conservée | `v2.0.0` |

Une migration SQL n’implique pas automatiquement une version majeure. Si le site est déjà en ligne, relever d’abord dans l’hébergeur le commit déployé, l’heure, l’identifiant de compilation et les migrations appliquées. Ne pas attribuer arbitrairement la version en ligne au dernier commit local.

**Préparer la livraison** dans une branche propre. Pour l’exemple `1.0.1`, lancer `npm version 1.0.1 --no-git-tag-version`, vérifier les deux fichiers npm et ajouter une entrée à `CHANGELOG.md` avec date, nouveautés, corrections, impacts et opérations requises. Faire relire et fusionner. Tester en recette le commit final, qui peut avoir changé lors de la fusion.

**Marquer le commit testé** uniquement après validation. Comparer le résultat de `git rev-parse HEAD` au SHA complet relevé en recette. Si les deux diffèrent, interrompre la procédure. Avant l’envoi, vérifier si l’hébergeur déclenche une publication sur les tags.

```bash
git status --short
git rev-parse HEAD
git tag -a v1.0.1 -m "2A 1.0.1 – correction du compteur"
git show --no-patch v1.0.1
git push origin refs/tags/v1.0.1
```

Ne jamais déplacer un tag publié. Une nouvelle correction reçoit un nouveau numéro. Conserver les versions compilées précédentes. Un tag identifie le code, mais ne restaure ni les données ni les fichiers.

### Fiche de mise en production à dupliquer

| Champ | À renseigner |
| --- | --- |
| Version cible et version précédente | Tags, SHA complets et identifiants de compilation |
| Responsable et créneau | Nom, date, heure et fuseau |
| Recette | Lien vers les contrôles et les scénarios validés |
| Données | Migrations attendues, durée, compatibilité avec la version précédente |
| Sauvegarde | Identifiant base et fichiers, date du dernier essai de restauration |
| Repli | Version à redéployer, personne qui décide, conditions d’arrêt |
| Résultat | Heure réelle, contrôles après publication, incidents éventuels |

**Avant** — désigner le responsable, éviter deux mises en production simultanées, vérifier la sauvegarde et le repli, annoncer toute interruption prévue. Si les changements sont incompatibles, prévoir une fenêtre de maintenance avec suspension des écritures.

**Pendant** — appliquer les migrations compatibles, contrôler leur succès, déployer la compilation approuvée puis tester accueil, connexion, tableau de bord et fonctionnalité modifiée avec un compte dédié. Éviter les paiements réels pendant les vérifications.

**Après** — surveiller erreurs, délais et écritures pendant au moins 30 minutes pour les premières livraisons. Compléter le journal, publier les notes utiles aux membres et vérifier à nouveau le lendemain.

## 7. Sauvegarder et restaurer

Définir avec le bureau deux limites. Le **RPO** correspond à la quantité de données qu’on accepte de perdre, mesurée en temps. Le **RTO** correspond au délai acceptable pour remettre le service en route. Exemple à valider pour les cotisations — perdre au maximum 15 minutes et rétablir le service en 4 heures. Une simple copie nocturne peut perdre presque 24 heures. Pour viser 15 minutes, prévoir une restauration à un instant donné avec archivage suffisamment fréquent, et une protection équivalente des fichiers.

- Automatiser les sauvegardes de PostgreSQL, des documents, des images et de la configuration nécessaire à la reprise. Sécuriser les clés de déchiffrement séparément. Un volume Docker seul ne suffit pas.
- Conserver une copie chiffrée hors du serveur, avec accès restreint et protection contre la suppression. Exemple initial à adapter aux obligations de confidentialité — 7 copies quotidiennes, 4 hebdomadaires et 3 mensuelles. Contrôler aussi les suppressions à échéance.
- Vérifier chaque jour le succès, la taille et la fraîcheur des sauvegardes. Alerter en cas d’absence. Avant une migration risquée, réaliser une copie cohérente de la base et des fichiers.
- Chaque mois, restaurer dans un environnement isolé sans e-mails ni transactions sortantes. Vérifier les lignes, les liens vers les fichiers, un téléchargement autorisé, un refus d’accès et les totaux de cotisations. Mesurer la durée, consigner le résultat et éliminer la copie de test selon la politique retenue.

Exemple pour répéter la procédure avec des données fictives. Configurer deux services de connexion PostgreSQL distincts, `2a_source_test` et `2a_restauration_vide`, avec des identifiants protégés. Créer au préalable une base cible vide et vérifier son nom et son serveur. Utiliser un répertoire privé hors du dépôt et des outils PostgreSQL compatibles avec le serveur.

```bash
set -e
umask 077
archive="2a-$(date -u +%Y%m%dT%H%M%SZ).dump"
psql "service=2a_source_test" -c '\conninfo'
psql "service=2a_restauration_vide" -c '\conninfo'
# Arrêter si les cibles ne sont pas celles prévues
pg_dump --format=custom --file="$archive" "service=2a_source_test"
pg_restore --list "$archive" > /dev/null
pg_restore --exit-on-error --no-owner --no-acl --dbname="service=2a_restauration_vide" "$archive"
```

Cet exercice copie une base. Il faut gérer séparément les rôles, privilèges, fichiers et secrets, puis tester les autorisations avec le compte applicatif. Le fichier produit doit être chiffré avant transfert ou archivage. Voir les [méthodes de sauvegarde PostgreSQL 16](https://www.postgresql.org/docs/16/backup.html).

## 8. Réagir à une panne

**Cas pratique** — la version 1.1.0 empêche les membres de se connecter. La 1.0.1 fonctionnait.

1. Suspendre les livraisons. Noter heure, version, symptômes et nombre de personnes touchées. Prévenir le bureau et annoncer la prochaine mise à jour.
2. Examiner les erreurs de l’application, la disponibilité de PostgreSQL, les migrations et les changements de configuration. Préserver les traces utiles sans diffuser de données personnelles.
3. Si l’ancienne version fonctionne avec le schéma actuel, redéployer sa compilation depuis l’hébergeur. Vérifier la connexion et les données. Le retour applicatif conserve les nouvelles écritures.
4. Si le schéma est incompatible ou si les données sont corrompues, suspendre les écritures concernées et prendre une copie de l’état actuel. Préparer une correction compatible ou restaurer en parallèle dans une base isolée. Réconcilier les nouvelles adhésions et opérations financières avant toute bascule approuvée. Ne jamais écraser directement la production avec la sauvegarde de la veille.
5. Pour une correction urgente, créer une branche depuis la version réellement en service, par exemple `git switch -c hotfix/connexion v1.0.1` depuis une copie propre. Ajouter un test qui reproduit la panne. Valider et publier la correction, puis la reporter sur `main` si celle-ci a avancé. Ne pas embarquer de travaux non validés.
6. Confirmer le rétablissement aux membres. Sous 48 heures, noter la cause, la durée, les données affectées et une mesure préventive avec responsable et échéance.

En cas d’accès possible à des pièces d’identité, limiter immédiatement l’accès aux fichiers concernés, préserver les journaux, déterminer le périmètre et faire évaluer les obligations de notification par le responsable compétent. Une URL difficile à deviner ne constitue pas un contrôle d’accès.

## 9. Planifier la maintenance

| Rythme proposé | Action | Preuve attendue |
| --- | --- | --- |
| En continu | Surveiller disponibilité publique, erreurs serveur, latence, disque, connexions SQL, envoi d’e-mails et sauvegardes | Alerte reçue par une personne désignée et son remplaçant |
| Chaque jour | Examiner les alertes, la dernière sauvegarde et les échecs de paiement ou d’envoi | État du jour et fiche pour chaque anomalie |
| Chaque semaine | Trier les demandes, examiner les avis de sécurité, lancer `npm audit` et `npm outdated`, tester les mises à jour en PR | Correctifs priorisés, aucune mise à jour forcée à l’aveugle |
| Chaque mois | Restaurer une sauvegarde, vérifier comptes administrateurs, coûts, capacité, certificats et échéances de domaine | Rapport de restauration chronométré et liste des accès revue |
| Chaque trimestre | Simuler une panne, vérifier les accès de secours, les versions prises en charge et la conservation des données | Procédure corrigée et testée par une seconde personne si disponible |

Exemples d’alertes à ajuster après observation — deux échecs de disponibilité consécutifs à une minute d’intervalle, espace disque libre inférieur à 20 %, sauvegarde quotidienne absente après 26 heures. Pour les données avec objectif de 15 minutes, surveiller aussi le retard d’archivage en continu. Toute suspicion de fuite ou de double débit exige une vérification immédiate.

## 10. Priorités propres à 2A

| Priorité | Constat dans la copie de travail | Condition de validation |
| --- | --- | --- |
| Immédiate si des fichiers réels existent | `app/api/membership/documents/route.ts` et `app/api/documents/route.ts` écrivent sous `public/uploads/documents`. Le champ `isPublic: false` ne protège pas à lui seul un fichier statique. | Stockage privé durable, contrôle des droits à chaque téléchargement, migration des anciens fichiers, anciennes URL bloquées et test de refus effectué. Voir le [dossier public de Next.js](https://nextjs.org/docs/app/api-reference/file-conventions/public-folder). |
| Avant livraison | `npm run build` passe désormais (vérifié le 18/12/2026, 56/56 pages, avec `.next` vidé au préalable). Le `<a href="/dashboard/projets">` de `src/components/personal-space/PersonalSpace.tsx` ligne 93, qui faisait échouer le lint strict du build, a été remplacé par `Link`. | Vérifié : build complet (cache `.next` vidé), `tsc --noEmit`, `npm run lint` et `npm test` (113/113) tous au vert. |
| Avant ouverture des comptes | `src/lib/email.ts` déclenche une erreur en production. | Intégrer le fournisseur, vérifier le domaine et tester la réception puis l’usage unique du lien en recette. |
| Avant migration réelle | 25 migrations présentes, dont 9 encore hors des commits. | Les inclure dans Git, tester PostgreSQL 16 vide puis la mise à niveau avec données et le retour applicatif. |
| Avant collecte de données réelles | Les envois de fichiers utilisent le disque local. L’hébergeur et le dispositif de reprise restent à confirmer. | Vérifier persistance après redéploiement, sauvegarde indépendante et restauration complète. |
| Prochaine itération | Le jeton est aussi stocké dans `localStorage` par `src/lib/api.ts`. | Examiner le passage à un cookie HttpOnly sécurisé avec protection CSRF adaptée et tests de session. |

### Ordre de mise en place conseillé

1. **Aujourd’hui** — identifier l’éventuelle version en ligne, traiter toute exposition de documents et sauvegarder le travail local.
2. **Prochaine PR** — corriger la compilation et l’hygiène Git, puis rendre les vérifications reproductibles sur une copie propre.
3. **Avant la première livraison maîtrisée** — isoler la recette, sécuriser les fichiers, rendre les e-mails opérationnels, tester migrations et restauration, activer les alertes.
4. **À chaque livraison** — remplir la fiche de version, valider le commit, déployer, vérifier puis consigner le résultat.

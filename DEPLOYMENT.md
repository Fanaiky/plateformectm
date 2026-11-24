# Mise en production

## Configuration du serveur

Configurer les variables d'environnement dans le panneau de l'hébergeur (ne pas les committer) :

- `CTMOTORS_ENV=production`
- `CTMOTORS_DB_HOST`, `CTMOTORS_DB_PORT`, `CTMOTORS_DB_NAME`
- `CTMOTORS_DB_USER` et `CTMOTORS_DB_PASSWORD` : compte MySQL dédié, jamais `root`
- `CTMOTORS_AUTH_RATE_LIMIT_KEY` : secret aléatoire d'au moins 32 caractères (par exemple 64 caractères hexadécimaux), requis en développement comme en production
- `CTMOTORS_FORCE_HTTPS=1` si le site est servi uniquement en HTTPS, notamment si TLS se termine sur un proxy

Pour générer un secret, utiliser le générateur cryptographique de l'hébergeur ou `bin2hex(random_bytes(32))` en PHP. Ne pas réutiliser le mot de passe MySQL. Si HTTPS se termine sur un proxy, celui-ci doit transmettre le nom d'hôte public dans `Host`; `CTMOTORS_FORCE_HTTPS=1` indique à l'application que les requêtes publiques sont en HTTPS.

En développement local, définir `CTMOTORS_AUTH_RATE_LIMIT_KEY` dans l'environnement du processus PHP. L'application refuse le traitement des connexions si cette variable est absente ou contient moins de 32 caractères; elle ne fournit aucune clé intégrée ni aucun repli sur le mot de passe de la base.

Les identifiants EmailJS nommés `PUBLIC_KEY`, `SERVICE_ID` et `TEMPLATE_ID` dans les scripts du navigateur sont des valeurs publiques nécessaires à l'API cliente; ils ne doivent pas contenir de clé privée ou de jeton privilégié. Restreindre leur usage aux domaines, modèles et quotas nécessaires dans le compte EmailJS. Toute clé privée EmailJS ou d'un autre fournisseur doit rester dans une variable d'environnement et être utilisée uniquement par un endpoint serveur.

Le compte de l'application doit disposer des droits nécessaires sur les tables utilisées : `prospect`, `poles`, `catalogues`, `telechargement`, `admin`, `dashboard_event`, `dashboard_page_stat` et `test_drives`. Vérifier également les colonnes attendues par les scripts avant le déploiement.

## Préparer MySQL

1. Sauvegarder la base puis vérifier le schéma et les tables applicatives existantes.
2. Exécuter une fois `backend/config/auth-rate-limit.sql` sur la base de production avec un compte habilité à créer cette table.
3. Accorder au compte MySQL de l'application les droits `SELECT`, `INSERT`, `UPDATE` et `DELETE` sur `client_auth_rate_limits`, ainsi que les droits nécessaires aux opérations habituelles de l'application sur ses autres tables.
4. Vérifier que la table apparaît dans `information_schema.TABLES` et que l'utilisateur applicatif peut la lire et y écrire.

La création de compte requiert également les colonnes `privacy_consent_at` et `privacy_policy_version` sur `prospect`. Le SQL proposé dans `backend/config/privacy-consent.sql` n'a pas été exécuté. Vérifier le schéma et faire valider la politique avant d'appliquer cette migration ; le nouveau code d'inscription dépend de ces colonnes.

## Paquet et fonctionnalités

Ne pas inclure `out.txt` ni `backend/debug-body.log` dans le paquet. Ils sont ignorés par Git; vérifier aussi le contenu de toute archive ou copie FTP avant envoi. Ne pas envoyer `.git`, fichiers locaux, secrets ou journaux.

La récupération de mot de passe est retirée de l'interface tant qu'un fournisseur d'e-mail de production et une URL publique HTTPS n'ont pas été configurés et validés. Les anciens endpoints de récupération restent indisponibles en production. L'inscription ouvre toujours une session sans confirmer l'adresse e-mail; activer une confirmation uniquement si cette règle métier est souhaitée et après configuration d'un service d'e-mail.

## Vérifications sur l'hébergement

Après déploiement, avec des comptes de test :

- créer un compte, puis se connecter et se déconnecter;
- vérifier le quota, puis télécharger un PDF et confirmer le compteur;
- ouvrir le tableau de bord avec un compte administrateur;
- vérifier que le cookie de session est `Secure`, `HttpOnly` et `SameSite=Lax`;
- confirmer qu'une connexion invalide est limitée après trop de tentatives;
- contrôler les journaux PHP et les erreurs réseau/base de données.

Les étapes MySQL et les essais d'hébergement ne sont pas validés par les vérifications locales.

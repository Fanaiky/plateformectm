# Mise en production

## Configuration du serveur

Le projet charge un fichier `.env` placé à la racine du site. Il est ignoré par Git et les règles `.htaccess` du projet bloquent l'accès HTTP aux fichiers commençant par un point. Transférer le `.env` uniquement avec le `.htaccess` de ce projet, puis vérifier que `https://myctmotors.mg/.env` renvoie 403 ou 404. Si l'hébergeur ignore `.htaccess`, ne placez pas le fichier dans la racine publique : demandez un emplacement privé ou une injection de variables au processus PHP.

Configurer dans `.env` les variables de production (ne pas les committer) :

- `CTMOTORS_ENV=production`
- `CTMOTORS_DB_HOST`, `CTMOTORS_DB_PORT`, `CTMOTORS_DB_NAME`
- `CTMOTORS_DB_USER` et `CTMOTORS_DB_PASSWORD` : compte MySQL dédié, jamais `root`
- `CTMOTORS_AUTH_RATE_LIMIT_KEY` : secret aléatoire d'au moins 32 caractères (par exemple 64 caractères hexadécimaux), requis en développement comme en production
- `CTMOTORS_FORCE_HTTPS=1` si le site est servi uniquement en HTTPS, notamment si TLS se termine sur un proxy

Pour générer un secret, utiliser le générateur cryptographique de l'hébergeur ou `bin2hex(random_bytes(32))` en PHP. Ne pas réutiliser le mot de passe MySQL. Si HTTPS se termine sur un proxy, celui-ci doit transmettre le nom d'hôte public dans `Host`; `CTMOTORS_FORCE_HTTPS=1` indique à l'application que les requêtes publiques sont en HTTPS.

En développement local, définir `CTMOTORS_AUTH_RATE_LIMIT_KEY` dans l'environnement du processus PHP. L'application refuse le traitement des connexions si cette variable est absente ou contient moins de 32 caractères; elle ne fournit aucune clé intégrée ni aucun repli sur le mot de passe de la base.

### E-mail sortant

Le courriel de bienvenue après inscription est envoyé côté serveur par PHPMailer via Brevo SMTP. Les formulaires de contact et de demande d’essai utilisent EmailJS depuis le navigateur; les demandes d’essai sont enregistrées en base avant la notification. Si EmailJS ne dispose pas d’un modèle valide, le formulaire de contact ouvre le brouillon mailto en secours.

Pour Brevo SMTP, configurer dans `.env` :

- `MAIL_DRIVER=smtp`
- `MAIL_HOST=smtp-relay.brevo.com`
- `MAIL_PORT=587` et `MAIL_ENCRYPTION=tls` (STARTTLS)
- `MAIL_USERNAME` : identifiant SMTP Brevo
- `MAIL_PASSWORD` : clé SMTP Brevo (pas la clé API)
- `MAIL_FROM_ADDRESS` : adresse d’expédition professionnelle vérifiée dans Brevo, sur `myctmotors.mg`
- `MAIL_FROM_NAME=MyCT Motors`
- `MAIL_ADMIN_ADDRESS` : destinataire si l’endpoint PHP de contact est réactivé
- `MAIL_TEST_TO` : destinataire du test SMTP facultatif
- `MAIL_LOGO_URL` : URL HTTPS publique du logo dans les e-mails

Le modèle EmailJS du test drive est configuré dans `frontend/assets/js/emailjs.js`. Créer aussi un modèle de contact dans EmailJS, puis inscrire son ID dans `contactTemplateId` de ce fichier. La clé publique est nécessaire dans le navigateur; restreindre les origines autorisées, les modèles et les quotas dans le compte EmailJS. Ne jamais y placer une clé API ou un secret privé EmailJS.

Le chargeur PHP lit `.env` à la racine et conserve la priorité des variables déjà injectées par l’hébergeur. Ne pas committer ce fichier. Sur la VPS, le transférer avec le `.htaccess` du projet et vérifier que `https://myctmotors.mg/.env` renvoie 403 ou 404. `CTMOTORS_DB_USER` doit être un utilisateur MySQL dédié, jamais `root` en production. Pour HTTPS terminé sur un proxy, définir `CTMOTORS_FORCE_HTTPS=1`.

PHPMailer 7.2.0 est fourni dans `backend/config/phpmailer` avec sa licence. Le serveur doit disposer d’OpenSSL. Le transport Brevo impose STARTTLS et `SMTPDebug=0`; une panne SMTP ne bloque pas la création du compte.

Après configuration Brevo, `php backend/config/smtp-test.php` vérifie uniquement SMTP pour le message de bienvenue. Tester séparément les formulaires EmailJS et contrôler leur résultat dans le tableau de bord EmailJS.
Le compte de l'application doit disposer des droits nécessaires sur les tables utilisées : `prospect`, `poles`, `catalogues`, `telechargement`, `admin`, `dashboard_event`, `dashboard_page_stat` et `test_drives`. Vérifier également les colonnes attendues par les scripts avant le déploiement.

## Préparer MySQL

1. Sauvegarder la base puis vérifier le schéma et les tables applicatives existantes.
2. Exécuter une fois `a-ne-pas-mettre-en-ligne/auth-rate-limit.sql` sur la base de production avec un compte habilité à créer cette table.
3. Accorder au compte MySQL de l'application les droits `SELECT`, `INSERT`, `UPDATE` et `DELETE` sur `client_auth_rate_limits`, ainsi que les droits nécessaires aux opérations habituelles de l'application sur ses autres tables.
4. Vérifier que la table apparaît dans `information_schema.TABLES` et que l'utilisateur applicatif peut la lire et y écrire.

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

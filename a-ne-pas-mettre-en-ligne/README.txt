Fichiers à exclure du transfert vers l'hébergement web.

- DEPLOYMENT.md : guide d'exploitation et procédure de déploiement.
.env : fichier de configuration secret; le projet le lit depuis la racine et le protège par .htaccess. Il doit être transféré seulement avec la protection HTTP vérifiée.
- auth-rate-limit.sql : script à exécuter une seule fois via l'outil d'administration MySQL si la table n'existe pas.

Ne placez jamais de vrais identifiants dans ce dossier ni dans le dépôt.
Excluez également le dossier .git/ du transfert FTP.
Les journaux out.txt et backend/debug-body.log ne sont pas présents actuellement;
ne les transférez pas s'ils sont créés ultérieurement.

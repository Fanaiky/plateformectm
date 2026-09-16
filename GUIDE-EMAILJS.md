# 📧 Guide EmailJS — trouver PUBLIC_KEY, SERVICE_ID, TEMPLATE_ID

Ce guide explique, étape par étape, comment obtenir les **3 identifiants** à coller dans
`suivi.js` pour que les e-mails de suivi soient envoyés automatiquement.

> Objectif final : remplir ceci dans [suivi.js](suivi.js) :
> ```js
> PUBLIC_KEY:  "..."   // étape 4
> SERVICE_ID:  "..."   // étape 2
> TEMPLATE_ID: "..."   // étape 3
> ```

---

## Étape 0 — Créer un compte (gratuit)

1. Va sur **https://dashboard.emailjs.com/sign-up**
2. Inscris-toi (avec Google c'est le plus rapide).
3. Confirme ton e-mail si demandé.

Le plan gratuit permet **200 e-mails / mois** — largement suffisant pour commencer.

---

## Étape 1 — Comprendre les 3 identifiants

| Identifiant     | À quoi ça sert                                   | Où le trouver           |
|-----------------|--------------------------------------------------|-------------------------|
| **SERVICE_ID**  | La boîte mail qui **envoie** (ex. ton Gmail)     | Menu « Email Services » |
| **TEMPLATE_ID** | Le modèle du mail (sujet + contenu + qui reçoit) | Menu « Email Templates »|
| **PUBLIC_KEY**  | La clé qui autorise le site à utiliser ton compte| Menu « Account »        |

---

## Étape 2 — SERVICE_ID (qui envoie)

1. Dans le menu de gauche, clique sur **« Email Services »**.
2. Clique sur **« Add New Service »**.
3. Choisis **Gmail** (ou Outlook/Hotmail selon ta boîte).
4. Clique sur **« Connect Account »** et autorise l'accès à ta boîte.
   👉 C'est **cette boîte** qui enverra les mails (l'expéditeur / « From »).
5. Clique sur **« Create Service »**.
6. Tu vois maintenant ton service dans la liste, avec un **Service ID**
   du genre `service_ab12cde`.

   ✅ **Copie ce Service ID** → c'est ton `SERVICE_ID`.

---

## Étape 3 — TEMPLATE_ID (le contenu du mail + qui reçoit)

1. Dans le menu de gauche, clique sur **« Email Templates »**.
2. Clique sur **« Create New Template »**.
3. Remplis les champs du modèle **exactement** comme ceci :

   - **To Email** :
     ```
     fiaro.loyola.andria@gmail.com
     ```
     (c'est **l'adresse qui RECEVRA** les statistiques — mets celle que tu veux)

   - **From Name** :
     ```
     Site CT Motors
     ```

   - **Subject** :
     ```
     {{sujet}}
     ```

   - **Content** (corps du message) — ⚠️ **triple accolades** pour afficher le HTML :
     ```
     {{{message_html}}}
     ```
     > Les `{{{ }}}` (3 accolades) affichent l'e-mail mis en forme (carte, couleurs).
     > Avec seulement `{{ }}` tu verrais le code HTML brut.
     > (Version texte de secours disponible via `{{historique}}` si besoin.)

   Les variables disponibles dans le template sont aussi :
   - `{{nom}}` : nom et prénom
   - `{{mail}}` : adresse e-mail
   - `{{tel}}` : téléphone
   - `{{catalogue}}` : catalogue choisi par le client
   - `{{pdf}}` : nom du fichier PDF téléchargé
   - `{{date_heure_connexion}}` : date et heure de connexion
   - `{{date_heure_telechargement}}` : date et heure du téléchargement

   Pour afficher directement ces informations sans la mise en forme HTML, tu peux utiliser :
   ```html
   <p><strong>Client :</strong> {{nom}}</p>
   <p><strong>E-mail :</strong> {{mail}}</p>
   <p><strong>Téléphone :</strong> {{tel}}</p>
   <p><strong>Catalogue choisi :</strong> {{catalogue}}</p>
   <p><strong>PDF téléchargé :</strong> {{pdf}}</p>
   <p><strong>Connexion :</strong> {{date_heure_connexion}}</p>
   <p><strong>Téléchargement :</strong> {{date_heure_telechargement}}</p>
   {{{message_html}}}
   ```

4. Clique sur **« Save »**.
5. En haut du template (ou dans « Settings »), tu vois le **Template ID**
   du genre `template_xy98zzz`.

   ✅ **Copie ce Template ID** → c'est ton `TEMPLATE_ID`.

> 💡 Les `{{sujet}}` et `{{historique}}` sont des « variables » : elles seront
> remplacées automatiquement par les vraies données envoyées par le site.
> Ne change pas leur orthographe (elles correspondent au code dans `suivi.js`).

---

## Étape 4 — PUBLIC_KEY (la clé d'autorisation)

1. Dans le menu de gauche, clique sur **« Account »**.
2. Ouvre l'onglet **« General »** (ou « API Keys »).
3. Cherche la ligne **« Public Key »** — une suite de lettres/chiffres
   du genre `A1bC2dE3fG4hI5j`.

   ✅ **Copie cette Public Key** → c'est ton `PUBLIC_KEY`.

> ℹ️ La Public Key est faite pour être visible dans le site : c'est normal.
> Ne partage JAMAIS ta « Private Key » ni ton mot de passe Gmail.

---

## Étape 5 — Coller les 3 identifiants dans le site

Ouvre [suivi.js](suivi.js) et remplace :

```js
const CONFIG = {
  PUBLIC_KEY:  "A1bC2dE3fG4hI5j",       // étape 4
  SERVICE_ID:  "service_ab12cde",       // étape 2
  TEMPLATE_ID: "template_xy98zzz",      // étape 3
  EMAIL_DEST:  "fiaro.loyola.andria@gmail.com"
};
```

Enregistre le fichier.

---

## Étape 6 — Tester

1. Ouvre le site via un **serveur local** (pas en double-clic `file://`) :
   ```
   python -m http.server 8000
   ```
   puis va sur `http://localhost:8000/formulaire.html`.
2. Remplis le formulaire et clique **Confirmer**.
3. Regarde la boîte de réception (**To Email** de l'étape 3).
   → tu dois recevoir un e-mail « Nouveau prospect ».

### Si rien n'arrive
- Ouvre la **console** du navigateur (touche **F12** → onglet « Console »).
  - `EmailJS non configuré` → une des 3 clés est encore vide.
  - `Échec envoi EmailJS` → vérifie que Service ID / Template ID / Public Key
    sont corrects et que le service Gmail est bien connecté.
- Vérifie le dossier **Spam** de la boîte de réception.
- Vérifie que le **To Email** du template n'est pas vide.

---

## Récapitulatif express

| Identifiant   | Menu EmailJS       | Ressemble à        |
|---------------|--------------------|--------------------|
| SERVICE_ID    | Email Services     | `service_ab12cde`  |
| TEMPLATE_ID   | Email Templates    | `template_xy98zzz` |
| PUBLIC_KEY    | Account → General  | `A1bC2dE3fG4hI5j`  |

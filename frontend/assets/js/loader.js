/* =====================================================================
   ÉCRAN DE CHARGEMENT (splash) — commun à toutes les pages
   ---------------------------------------------------------------------
   - Affiche le loader #ctSplash présent dans le HTML dès l'ouverture de
     la page, puis le masque en fondu une fois la page prête (avec un
     temps d'affichage minimum pour que la transition reste fluide).
   - Expose window.CTLoader.show(message) / hide() pour réafficher le
     loader lors des transitions (envoi du formulaire, navigation...).
   Chargé dans le <head>, après theme.js.
   ===================================================================== */
(function () {
  const MIN_VISIBLE = 700;          // durée minimale d'affichage (ms)
  const start = Date.now();

  function getSplash() {
    return document.getElementById("ctSplash")
        || document.getElementById("ctLoader")
        || document.querySelector(".ct-loader");
  }

  function hideSplash() {
    const splash = getSplash();
    if (splash) splash.classList.add("is-hidden");
  }

  function scheduleHide() {
    const wait = Math.max(0, MIN_VISIBLE - (Date.now() - start));
    setTimeout(hideSplash, wait);
  }

  // API globale pour les transitions de page
  window.CTLoader = {
    show: function (message) {
      const splash = getSplash();
      if (!splash) return;
      if (message) {
        const title = splash.querySelector(".ct-loader__title");
        if (title) title.textContent = message;
      }
      splash.classList.remove("is-hidden");
    },
    hide: hideSplash
  };

  // Réaffiche le loader quand l'utilisateur revient via l'historique
  // (page restaurée depuis le cache : on ne veut pas d'écran figé).
  window.addEventListener("pageshow", function (e) {
    if (e.persisted) hideSplash();
  });

  // Affiche le loader CT Motors pendant la navigation vers la page contact
  // (lien externe vers ctmotors.mg) : l'écran reste visible jusqu'à ce que
  // le navigateur quitte la page en cours.
  document.addEventListener("click", function (e) {
    const link = e.target.closest && e.target.closest('a[href*="ctmotors.mg/contact"]');
    if (!link) return;
    // On laisse la navigation se faire normalement ; on affiche juste le loader.
    window.CTLoader.show("Redirection vers CT Motors…");
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", scheduleHide);
  } else {
    scheduleHide();
  }
})();

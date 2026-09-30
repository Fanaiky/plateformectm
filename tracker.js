(function () {
  // Récupère l'URL relative de la page actuelle (ex: "/index.html", "/contact.html")
  const pagePath = window.location.pathname || '/';
  const entryTime = Date.now();

  // 1. Enregistrer immédiatement la visite au chargement de la page
  function trackView() {
    fetch('/api/track-visit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        page: pagePath,
        timestamp: new Date().toISOString()
      })
    }).catch(() => {
      // Gestion silencieuse des erreurs réseau
    });
  }

  // 2. Calculer et envoyer le temps passé lors du départ
  function trackTimeSpent() {
    const timeSpentSeconds = Math.round((Date.now() - entryTime) / 1000);

    // Ne pas envoyer si le temps passé est égal à 0 seconde
    if (timeSpentSeconds <= 0) return;

    const data = JSON.stringify({
      page: pagePath,
      timeSpent: timeSpentSeconds
    });

    // navigator.sendBeacon garantit l'envoi même si le navigateur se ferme
    if (navigator.sendBeacon) {
      navigator.sendBeacon('/api/track-time', data);
    } else {
      fetch('/api/track-time', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: data,
        keepalive: true
      }).catch(() => {});
    }
  }

  // Lancer le suivi de la visite initiale
  trackView();

  // Écouter le changement de visibilité (fermeture d'onglet, changement d'onglet ou fermeture du navigateur)
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') {
      trackTimeSpent();
    }
  });
})();
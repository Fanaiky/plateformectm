(function () {
  const pagePath = window.location.pathname || '/';

  // 1. Exclure la page d'administration du tracking
  if (pagePath.includes('dashboard.html')) {
    return; // Interrompt l'exécution du script
  }

  // Adresse de votre serveur Express Node.js
  const BACKEND_URL = 'http://localhost:3000';
  const entryTime = Date.now();

  // 2. Enregistrer immédiatement la visite au chargement
  function trackView() {
    fetch(`${BACKEND_URL}/api/track-visit`, {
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

  // 3. Calculer et envoyer le temps passé lors du départ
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
      navigator.sendBeacon(`${BACKEND_URL}/api/track-time`, data);
    } else {
      fetch(`${BACKEND_URL}/api/track-time`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: data,
        keepalive: true
      }).catch(() => {});
    }
  }

  // Lancer le suivi de la visite initiale
  trackView();

  // Écouter le changement de visibilité (fermeture d'onglet, changement d'onglet)
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') {
      trackTimeSpent();
    }
  });
})();
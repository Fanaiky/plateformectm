const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

// 1. Déclaration de l'application Express
const app = express();
const PORT = 3000;
const STATS_FILE = path.join(__dirname, 'stats.json');

// --- MOT DE PASSE DU DASHBOARD ---
const DASHBOARD_PASSWORD = "admin123";

// 2. Middlewares
app.use(cors()); // Autorise le port 5500 à communiquer avec le port 3000
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.text());

// Stockage des statistiques
let stats = {
  visits: {},
  timeSpent: {}
};

function loadStats() {
  if (fs.existsSync(STATS_FILE)) {
    try {
      const data = fs.readFileSync(STATS_FILE, 'utf8');
      stats = JSON.parse(data);
    } catch (err) {
      console.error('Erreur lecture stats.json:', err);
    }
  } else {
    saveStats();
  }
}

function saveStats() {
  try {
    fs.writeFileSync(STATS_FILE, JSON.stringify(stats, null, 2), 'utf8');
  } catch (err) {
    console.error('Erreur sauvegarde stats.json:', err);
  }
}

loadStats();

// 3. ROUTES API
app.post('/api/login', (req, res) => {
  const data = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
  const password = data ? data.password : null;

  if (password === DASHBOARD_PASSWORD) {
    return res.status(200).json({ status: 'ok', authenticated: true });
  } else {
    return res.status(401).json({ status: 'error', message: 'Mot de passe incorrect' });
  }
});

app.get('/api/stats', (req, res) => {
  res.json(stats);
});

// Route pour télécharger les statistiques au format CSV
app.get('/api/stats/download-csv', (req, res) => {
  let csv = 'Page;Nombre de visites;Temps total (secondes);Temps moyen (secondes)\n';

  const pages = Object.keys(stats.visits);
  pages.sort((a, b) => stats.visits[b] - stats.visits[a]);

  pages.forEach(page => {
    const visits = stats.visits[page] || 0;
    const totalTime = stats.timeSpent[page] || 0;
    const avgTime = visits > 0 ? Math.round(totalTime / visits) : 0;
    csv += `"${page}";${visits};${totalTime};${avgTime}\n`;
  });

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="statistiques.csv"');
  res.status(200).send('\uFEFF' + csv); // \uFEFF garantit la prise en compte de l'UTF-8 par Excel
});

app.post('/api/track-visit', (req, res) => {
  const data = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
  const page = data.page || 'inconnue';
  stats.visits[page] = (stats.visits[page] || 0) + 1;
  saveStats();
  res.status(200).json({ status: 'ok' });
});

app.post('/api/track-time', (req, res) => {
  const data = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
  const page = data.page || 'inconnue';
  const time = parseInt(data.timeSpent, 10) || 0;
  stats.timeSpent[page] = (stats.timeSpent[page] || 0) + time;
  saveStats();
  res.status(200).json({ status: 'ok' });
});

app.get('/', (req, res) => {
  res.redirect('/catalogue.html');
});

// 4. Fichiers statiques
app.use(express.static(__dirname));

// 5. Démarrage
app.listen(PORT, () => {
  console.log(`Serveur démarré sur http://localhost:${PORT}`);
});
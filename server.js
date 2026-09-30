const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();

// Utiliser le port fourni par l'environnement (cPanel/Passenger) ou 3000 par défaut
const PORT = process.env.PORT || 3000;
const STATS_FILE = path.join(__dirname, 'stats.json');

// Mot de passe d'administration (modifiable via la variable d'environnement cPanel)
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "votre_mot_de_passe_securise";

app.use(cors());
app.use(express.json());

// Servir tous les fichiers statiques directement depuis la racine du projet
app.use(express.static(__dirname));

// Helper pour lire les données
function readStats() {
  if (!fs.existsSync(STATS_FILE)) {
    return { visits: {}, timeSpent: {} };
  }
  try {
    const data = fs.readFileSync(STATS_FILE, 'utf8');
    return JSON.parse(data);
  } catch (err) {
    return { visits: {}, timeSpent: {} };
  }
}

// Helper pour sauvegarder les données
function saveStats(stats) {
  fs.writeFileSync(STATS_FILE, JSON.stringify(stats, null, 2), 'utf8');
}

// Routes API
app.post('/api/login', (req, res) => {
  const { password } = req.body;
  if (password === ADMIN_PASSWORD) {
    return res.status(200).json({ success: true, message: 'Connexion réussie' });
  }
  return res.status(401).json({ success: false, message: 'Mot de passe incorrect' });
});

app.post('/api/track', (req, res) => {
  const { page, timeSpent } = req.body;
  if (!page) return res.status(400).json({ error: 'Nom de page requis' });

  const stats = readStats();
  if (!stats.visits[page]) stats.visits[page] = 0;
  if (!stats.timeSpent[page]) stats.timeSpent[page] = 0;

  stats.visits[page] += 1;
  if (timeSpent && typeof timeSpent === 'number') {
    stats.timeSpent[page] += timeSpent;
  }

  saveStats(stats);
  res.json({ success: true });
});

app.get('/api/stats', (req, res) => {
  res.json(readStats());
});

app.get('/api/stats/download-csv', (req, res) => {
  const stats = readStats();
  const pages = Object.keys(stats.visits || {});

  let csvContent = '\uFEFF'; // BOM UTF-8
  csvContent += 'Page;Nombre de visites;Temps total passe (s);Temps moyen / visite (s)\n';

  pages.forEach(page => {
    const visits = stats.visits[page] || 0;
    const totalTime = stats.timeSpent[page] || 0;
    const avgTime = visits > 0 ? Math.round(totalTime / visits) : 0;
    csvContent += `"${page}";${visits};${totalTime};${avgTime}\n`;
  });

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename=statistiques_audience.csv');
  res.send(csvContent);
});

// Redirection pour le tableau de bord
app.get('/dashboard', (req, res) => {
  res.sendFile(path.join(__dirname, 'dashboard.html'));
});

// Route par défaut (s'il s'agit d'une page non trouvée, sert dashboard.html)
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'dashboard.html'));
});

app.listen(PORT, () => {
  console.log(`Serveur prêt sur le port ${PORT}`);
});
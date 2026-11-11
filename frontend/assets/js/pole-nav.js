async function chargerNavigationPoles() {
  const menu = document.querySelector(".nav-products-menu");
  if (!menu) return;

  try {
    const response = await fetch("../backend/catalogues-api.php", { cache: "no-store" });
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Erreur HTTP " + response.status);
    }
    if (!data || !Array.isArray(data.poles)) {
      throw new Error("La réponse de l'API ne contient pas la liste des pôles.");
    }

    menu.replaceChildren();

    data.poles.forEach((pole) => {
      const link = document.createElement("a");
      link.href = "liste-pole.html?pole=" + encodeURIComponent(pole.nom);
      link.dataset.pole = pole.nom;
      link.textContent = pole.nom;
      menu.appendChild(link);
    });
  } catch (error) {
    console.error("Impossible de charger les pôles de navigation :", error);
  }
}

chargerNavigationPoles();

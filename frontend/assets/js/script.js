// Logo displayed when a catalogue has no configured image.
const LOGO_PAR_DEFAUT = "none";

const PDF_PAR_DEFAUT = "";

let POLES = [];

/* =====================================================================
   AFFICHAGE (ne pas modifier sauf besoin)
   ===================================================================== */

// Récupération des éléments de la page
const polesContainer = document.getElementById("polesContainer");
const brandsSection = document.getElementById("brandsSection");
const brandsContainer = document.getElementById("brandsContainer");
const selectedPoleTitle = document.getElementById("selectedPoleTitle");
const poleFilters = document.getElementById("poleFilters");
const brandsPagination = document.getElementById("brandsPagination");
let currentMarques = [];

document.addEventListener("ctmotors-theme-change", () => {
  const image = document.getElementById("inlineBrandLogo");
  if (!image || !image.dataset.themeLogoLight) return;
  image.src = document.documentElement.dataset.theme === "dark"
    ? image.dataset.themeLogoDark
    : image.dataset.themeLogoLight;
});

const POLE_PRESENTATIONS = {
  AUTO: '<g transform="translate(12 12) scale(0.052) translate(-256 -254)"><path fill="currentColor" stroke="none" d="M113 173H77Q63 173 64 188Q65 204 91 210L119 207Z"/><path fill="currentColor" stroke="none" d="M399 173H435Q449 173 448 188Q447 204 421 210L393 207Z"/><path fill="currentColor" stroke="none" fill-rule="evenodd" d="M112 190L143 125Q155 94 185 93Q256 87 327 93Q357 94 369 125L400 190L432 234Q454 256 454 282L454 345Q454 368 439 377L439 404Q439 421 423 421L395 421Q379 421 379 404L379 374L133 374L133 404Q133 421 117 421L89 421Q73 421 73 404L73 377Q58 368 58 345L58 282Q58 256 80 234ZM128 187L155 130Q165 111 187 111Q256 106 325 111Q347 111 357 130L384 187Q256 202 128 187ZM94 250Q104 236 122 242L137 249Q150 256 147 270Q143 286 126 285L104 282Q83 277 84 261Q85 255 94 250ZM418 250Q408 236 390 242L375 249Q362 256 365 270Q369 286 386 285L408 282Q429 277 428 261Q427 255 418 250ZM182 256L330 256Q345 256 341 271Q335 289 320 290L192 290Q177 289 171 271Q167 256 182 256ZM82 339a22 22 0 1 0 44 0a22 22 0 1 0 -44 0ZM386 339a22 22 0 1 0 44 0a22 22 0 1 0 -44 0Z"/><path fill="currentColor" stroke="none" d="M154 389Q154 370 167 346Q182 316 207 316L305 316Q330 316 345 346Q358 370 358 389Z"/></g>',
  MOTO: '<path fill="currentColor" stroke="none" fill-rule="evenodd" d="M1.8000000000000003 16.6a3.4 3.4 0 1 0 6.8 0 3.4 3.4 0 1 0 -6.8 0ZM3.1 16.6a2.1 2.1 0 1 1 4.2 0 2.1 2.1 0 1 1 -4.2 0Z"/><path fill="currentColor" stroke="none" fill-rule="evenodd" d="M15.4 16.6a3.4 3.4 0 1 0 6.8 0 3.4 3.4 0 1 0 -6.8 0ZM16.7 16.6a2.1 2.1 0 1 1 4.2 0 2.1 2.1 0 1 1 -4.2 0Z"/><path fill="currentColor" stroke="none" d="M5.6 11.6Q6.8 9.8 9.2 9.8H12.4Q13.6 9.8 14.4 10.7L15.8 12.2H10.8L9.5 14.2H6.8Z"/><path fill="currentColor" stroke="none" d="M14 10.4 16.5 7.9H18.1L17.3 11 15.5 11.2Z"/><path fill="currentColor" stroke="none" d="M9.6 14.4H13.6V16.4H9.6Z"/><path fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" d="M7.4 13.6 5.2 16.6M17.4 9.6 18.8 16.6M15.2 7.2H17.8M3.4 11.4H6"/>',
  "QUAD & SSV": '<g transform="translate(12 12) scale(0.0368) translate(-369 -375)"><path fill="none" stroke="currentColor" stroke-width="19" stroke-linecap="round" stroke-linejoin="round" d="M266 252 292 208H343"/><path fill="currentColor" stroke="none" d="M104 284Q104 280 110 280H228Q236 280 236 288Q236 298 226 300H110Q104 300 104 294Z"/><path fill="none" stroke="currentColor" stroke-width="14" stroke-linecap="round" stroke-linejoin="round" d="M114 266H172L190 284"/><path fill="currentColor" stroke="none" d="M534 284Q534 280 540 280H652Q660 282 660 289Q658 298 650 298H542Q534 298 534 290Z"/><path fill="none" stroke="currentColor" stroke-width="14" stroke-linecap="round" stroke-linejoin="round" d="M562 280 578 262H636"/><path fill="none" stroke="currentColor" stroke-width="16" stroke-linecap="round" stroke-linejoin="round" d="M102 322Q86 338 85 358V396L102 414"/><path fill="none" stroke="currentColor" stroke-width="14" stroke-linecap="round" stroke-linejoin="round" d="M122 332 258 316M232 346 252 318M480 342 632 318"/><path fill="currentColor" stroke="none" d="M378 306Q380 298 402 296L496 283Q520 281 520 300Q518 312 500 316L396 326Q378 326 378 306Z"/><path fill="currentColor" stroke="none" d="M224 264Q236 254 262 258Q296 262 328 276Q352 290 378 330L452 346 430 418Q426 430 410 432H336Q322 430 318 416L274 336Q252 304 232 276Z"/><path fill="currentColor" stroke="none" d="M312 448Q312 440 322 440H432Q442 440 442 448Q442 462 432 464H322Q312 462 312 448Z"/><path fill="currentColor" stroke="none" fill-rule="evenodd" d="M92 460a98 98 0 1 0 196 0a98 98 0 1 0 -196 0ZM142 460a48 48 0 1 1 96 0a48 48 0 1 1 -96 0Z"/><circle cx="190" cy="460" r="28" fill="currentColor" stroke="none"/><path fill="currentColor" stroke="none" fill-rule="evenodd" d="M457 460a98 98 0 1 0 196 0a98 98 0 1 0 -196 0ZM507 460a48 48 0 1 1 96 0a48 48 0 1 1 -96 0Z"/><circle cx="555" cy="460" r="28" fill="currentColor" stroke="none"/></g>',
  "SSV & QUAD": '<g transform="translate(12 12) scale(0.0368) translate(-369 -375)"><path fill="none" stroke="currentColor" stroke-width="19" stroke-linecap="round" stroke-linejoin="round" d="M266 252 292 208H343"/><path fill="currentColor" stroke="none" d="M104 284Q104 280 110 280H228Q236 280 236 288Q236 298 226 300H110Q104 300 104 294Z"/><path fill="none" stroke="currentColor" stroke-width="14" stroke-linecap="round" stroke-linejoin="round" d="M114 266H172L190 284"/><path fill="currentColor" stroke="none" d="M534 284Q534 280 540 280H652Q660 282 660 289Q658 298 650 298H542Q534 298 534 290Z"/><path fill="none" stroke="currentColor" stroke-width="14" stroke-linecap="round" stroke-linejoin="round" d="M562 280 578 262H636"/><path fill="none" stroke="currentColor" stroke-width="16" stroke-linecap="round" stroke-linejoin="round" d="M102 322Q86 338 85 358V396L102 414"/><path fill="none" stroke="currentColor" stroke-width="14" stroke-linecap="round" stroke-linejoin="round" d="M122 332 258 316M232 346 252 318M480 342 632 318"/><path fill="currentColor" stroke="none" d="M378 306Q380 298 402 296L496 283Q520 281 520 300Q518 312 500 316L396 326Q378 326 378 306Z"/><path fill="currentColor" stroke="none" d="M224 264Q236 254 262 258Q296 262 328 276Q352 290 378 330L452 346 430 418Q426 430 410 432H336Q322 430 318 416L274 336Q252 304 232 276Z"/><path fill="currentColor" stroke="none" d="M312 448Q312 440 322 440H432Q442 440 442 448Q442 462 432 464H322Q312 462 312 448Z"/><path fill="currentColor" stroke="none" fill-rule="evenodd" d="M92 460a98 98 0 1 0 196 0a98 98 0 1 0 -196 0ZM142 460a48 48 0 1 1 96 0a48 48 0 1 1 -96 0Z"/><circle cx="190" cy="460" r="28" fill="currentColor" stroke="none"/><path fill="currentColor" stroke="none" fill-rule="evenodd" d="M457 460a98 98 0 1 0 196 0a98 98 0 1 0 -196 0ZM507 460a48 48 0 1 1 96 0a48 48 0 1 1 -96 0Z"/><circle cx="555" cy="460" r="28" fill="currentColor" stroke="none"/></g>',
  VELO: '<path fill="currentColor" stroke="none" fill-rule="evenodd" d="M1.5999999999999996 15.6a4 4 0 1 0 8 0 4 4 0 1 0 -8 0ZM2.9999999999999996 15.6a2.6 2.6 0 1 1 5.2 0 2.6 2.6 0 1 1 -5.2 0Z"/><path fill="currentColor" stroke="none" fill-rule="evenodd" d="M14.399999999999999 15.6a4 4 0 1 0 8 0 4 4 0 1 0 -8 0ZM15.799999999999999 15.6a2.6 2.6 0 1 1 5.2 0 2.6 2.6 0 1 1 -5.2 0Z"/><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" d="M5.6 15.6 9.6 9.4H15.2L18.4 15.6M5.6 15.6H12.4L15.2 9.4M9.6 9.4 12.4 15.6M7.8 7.6H11M14.2 7H17"/><circle cx="12.4" cy="15.6" r="1.5" fill="currentColor" stroke="none"/>',
  TRICYCLE: '<g transform="translate(12 12) scale(0.12) translate(-102 -132)"><path fill="currentColor" stroke="none" d="M37 76Q28 76 28 82Q28 88 43 88L181 87Q191 87 190 80Q189 73 181 73Z"/><path fill="currentColor" stroke="none" d="M47 91L57 91L51 158L34 158Z"/><path fill="currentColor" stroke="none" d="M98 90L103 90L103 131L175 131L175 91L180 91L180 159L97 159Z"/><path fill="currentColor" stroke="none" d="M98 137L180 137L181 163Q181 172 170 172L155 172Q153 151 138 151Q121 151 120 172L98 172Z"/><path fill="currentColor" stroke="none" d="M47 91L58 91L57 126L95 126L95 169L70 169L54 130L54 158L33 158L31 125Z"/><path fill="currentColor" stroke="none" d="M98 90L103 90L103 130L98 130Z"/><path fill="currentColor" stroke="none" d="M103 131L174 131L174 136L103 136Z"/><path fill="currentColor" stroke="none" d="M165 111Q171 106 173 111L171 123L160 123Z"/><path fill="currentColor" stroke="none" d="M13 148Q27 139 39 140L39 145Q26 144 14 153Z"/><path fill="currentColor" stroke="none" fill-rule="evenodd" d="M10 171a18 18 0 1 0 36 0a18 18 0 1 0 -36 0ZM18 171a10 10 0 1 1 20 0a10 10 0 1 1 -20 0Z"/><path fill="currentColor" stroke="none" fill-rule="evenodd" d="M120 171a20 20 0 1 0 40 0a20 20 0 1 0 -40 0ZM128 171a12 12 0 1 1 24 0a12 12 0 1 1 -24 0Z"/></g>',
  AFTERMARKET: '<path fill="currentColor" stroke="none" fill-rule="evenodd" d="M11.00 6.75 L12.64 6.80 L12.64 8.40 L11.00 8.45 L10.60 9.40 L11.73 10.60 L10.60 11.73 L9.40 10.60 L8.45 11.00 L8.40 12.64 L6.80 12.64 L6.75 11.00 L5.80 10.60 L4.60 11.73 L3.47 10.60 L4.60 9.40 L4.20 8.45 L2.56 8.40 L2.56 6.80 L4.20 6.75 L4.60 5.80 L3.47 4.60 L4.60 3.47 L5.80 4.60 L6.75 4.20 L6.80 2.56 L8.40 2.56 L8.45 4.20 L9.40 4.60 L10.60 3.47 L11.73 4.60 L10.60 5.80ZM6.1 7.6a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0 -3 0Z"/><g transform="rotate(-45 12 12)"><rect x="10.9" y="9.6" width="2.2" height="10" rx="1.1" fill="currentColor" stroke="none"/><path fill="currentColor" stroke="none" d="M10.5 22.4V19.6H13.5V22.4A3.7 3.7 0 1 0 10.5 22.4Z"/></g>'
};

function iconePourPole(nom) {
  const cle = nom.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase();
  return POLE_PRESENTATIONS[cle]
    || '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18"/>';
}

// 1) Créer un bouton pour chaque pôle
// POLES.forEach((pole) => {
//   const bouton = document.createElement("button");
//   bouton.className = "pole-button";
//   bouton.textContent = pole.nom;
//   bouton.addEventListener("click", () => afficherMarques(pole));
//   polesContainer.appendChild(bouton);
// });

// // Les liens de navigation ouvrent directement les marques de la catégorie.
// document.querySelectorAll(".catalog-nav [data-pole]").forEach((lien) => {
//   lien.addEventListener("click", (event) => {
//     event.preventDefault();
//     const pole = POLES.find((item) => item.nom === lien.dataset.pole);
//     if (pole) afficherMarques(pole);
//   });
// });
// function afficherNavigationPoles() {
//   const nav = decodeURIComponent.querySelector(".catalog-nav");
//   const lienContact = nav.querySelector('a[href="#contact"]');

//   nav.querySelectorAll("[data-pole]").forEach((lien) => lien.remove());
//   POLES.forEach((pole) => {
//     const lien = document.createElement("a")
//     lien.href = "liste-pole.html?pole" + encodeURIComponent(pole.nom)
//     lien.dataset.pole = pole.nom
//     lien.textContent = pole.nom
//     lien.addEventListener("click", (event) => {
//       event.preventDefault()
//       afficherMarques(pole)
//     })
//     if (lienContact) nav.insertBefore(lien, lienContact)
//     else nav.appendChild(lien)
//   })
// }
function afficherNavigationPoles() {
  const menu = document.querySelector(".nav-products-menu");
  if (!menu) return;

  menu.replaceChildren();

  POLES.forEach((pole) => {
    const lien = document.createElement("a");
    lien.href = "liste-pole.html?pole=" + encodeURIComponent(pole.nom);
    lien.dataset.pole = pole.nom;
    lien.textContent = pole.nom;
    lien.addEventListener("click", (event) => {
      event.preventDefault();
      afficherMarques(pole);
    });
    menu.appendChild(lien);
  });
}

function ouvrirCatalogue(nom, description, pdf, logo, logoDark, imageReference, pole) {
  sessionStorage.setItem("catalogue", JSON.stringify({
    nom, description: description || "", pdf, logo, logoDark: logoDark || "",
    imageReference: imageReference || "", pole: pole || ""
  }));
  if (window.SUIVI) {
    SUIVI.definirCatalogue(nom, pdf);
    SUIVI.ajouterAction(nom + " sélectionné");
  }
  if (pdf) {
    window.location.href = "catalogue.html?nom=" + encodeURIComponent(nom)
      + "&pole=" + encodeURIComponent(pole || "");
    return;
  }
  afficherCatalogueIntegre({ nom, description, pdf, logo, logoDark, imageReference });
}

function ouvrirTestDrive(marque, modele = null) {
  const nomMarque = typeof marque === "string" ? marque : marque.nom;
  if (nomMarque.trim().toUpperCase() === "BOSCH") return;
  const imageMarque = typeof marque === "object"
    ? marque.imageReference || marque.logo || ""
    : "";
  const contexte = {
    marque: nomMarque,
    modele: modele?.nom || "",
    image: modele?.image || imageMarque,
    modeleRequis: Boolean(modele)
  };
  sessionStorage.setItem("testdrive", JSON.stringify({
    ...contexte,
    vehicule: modele?.nom || ""
  }));
  if (window.SUIVI) {
    SUIVI.ajouterAction("Test drive demandé - " + [nomMarque, modele?.nom].filter(Boolean).join(" "));
  }
  if (window.CTLoader) CTLoader.show("Ouverture du formulaire de test drive");
  const params = new URLSearchParams({
    marque: nomMarque,
    modeleRequis: contexte.modeleRequis ? "1" : "0"
  });
  if (contexte.modele) params.set("modele", contexte.modele);
  window.location.href = "test-drive.html?" + params.toString();
}

let pdfjsLoadPromise;

function chargerPdfJs() {
  if (window.pdfjsLib) return Promise.resolve();
  if (!pdfjsLoadPromise) {
    pdfjsLoadPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "assets/vendor/pdfjs/pdf.min.js";
      script.onload = resolve;
      script.onerror = () => reject(new Error("PDF.js indisponible"));
      document.head.appendChild(script);
    });
  }
  return pdfjsLoadPromise;
}

async function afficherCatalogueIntegre(marque) {
  const galerie = document.getElementById("brandsGallery");
  const lecteur = document.getElementById("inlineCatalogue");
  const logo = document.getElementById("inlineBrandLogo");
  const titre = document.getElementById("inlineCatalogueTitle");
  const description = document.getElementById("inlineCatalogueDescription");
  const wrap = document.getElementById("inlinePdfWrap");
  const canvas = document.getElementById("inlinePdfCanvas");
  const loader = document.getElementById("inlinePdfLoader");
  const sansPdf = document.getElementById("inlineNoPdf");
  const telecharger = document.getElementById("inlineDownloadPdf");
  if (!lecteur) return;

  titre.textContent = marque.nom || "Marque";
  description.textContent = marque.description || "";
  description.classList.toggle("hidden", !marque.description);
  logo.alt = marque.nom || "Marque";
  logo.style.display = marque.logo ? "block" : "none";
  logo.src = marque.logo || "";
  logo.onerror = () => { logo.style.display = "none"; };
  if (marque.logoDark) {
    logo.dataset.themeLogoLight = marque.logo;
    logo.dataset.themeLogoDark = marque.logoDark;
    logo.src = document.documentElement.dataset.theme === "dark" ? marque.logoDark : marque.logo;
  } else {
    delete logo.dataset.themeLogoLight;
    delete logo.dataset.themeLogoDark;
  }

  canvas.replaceChildren();
  wrap.classList.add("hidden");
  sansPdf.classList.add("hidden");
  telecharger.classList.add("hidden");
  loader.classList.remove("is-hidden");
  galerie.classList.add("hidden");
  lecteur.classList.remove("hidden");
  lecteur.scrollIntoView({ behavior: "instant", block: "start" });

  if (marque.pdf) {
    wrap.classList.remove("hidden");
    const nomPdf = String(marque.pdf).replace(/\\/g, "/").split("/").pop().split("?")[0];
    const urlView = window.CTCatalogue?.urlFor("view", nomPdf);
    const urlDownload = window.CTCatalogue?.urlFor("download", nomPdf);
    if (urlView && window.CTCatalogue) await chargerPdfJs().catch(() => {});
    if (urlView && window.CTCatalogue && window.pdfjsLib) {
      telecharger.href = urlDownload;
      telecharger.classList.remove("hidden");
      telecharger.textContent = "Vérification du quota…";
      fetch("../backend/statut.php", { credentials: "same-origin", headers: { Accept: "application/json" } })
        .then(r => r.ok ? r.json() : null)
        .then(statut => {
          if (!statut?.success) { telecharger.textContent = "Télécharger le PDF"; return; }
          const epuise = Number(statut.restant) <= 0;
          telecharger.textContent = epuise ? `Limite atteinte : ${statut.limite} téléchargements au total` : `Télécharger le PDF (${statut.restant} restant${Number(statut.restant) > 1 ? "s" : ""})`;
          telecharger.dataset.epuise = epuise ? "1" : "0";
          telecharger.dataset.limite = String(statut.limite);
        }).catch(() => { telecharger.textContent = "Télécharger le PDF"; });
      telecharger.onclick = (event) => {
        if (telecharger.dataset.epuise === "1") {
          event.preventDefault();
          afficherMessageCatalogue("Vous avez atteint la limite de téléchargements tous catalogues confondus.", true);
        } else if (window.SUIVI) {
          SUIVI.ajouterAction("Téléchargement du catalogue " + marque.nom);
        }
      };
      if (window.SUIVI) SUIVI.definirCatalogue(marque.nom, nomPdf);
      try {
        await window.CTCatalogue.afficherPdf(urlView, () => loader.classList.add("is-hidden"), canvas);
        if (window.SUIVI) SUIVI.ajouterAction("Catalogue " + marque.nom + " ouvert");
        if (window.CTTrackEvent) window.CTTrackEvent("catalogue_view", marque.nom);
      } catch (erreur) {
        console.error("Échec du rendu PDF intégré :", erreur);
        loader.classList.add("is-hidden");
        canvas.replaceChildren();
        sansPdf.textContent = erreur.status === 401
          ? "Votre session a expiré. Veuillez vous reconnecter pour consulter ce catalogue."
          : "Le catalogue PDF n’a pas pu être chargé. Les informations de la marque restent disponibles.";
        sansPdf.classList.remove("hidden");
      }
    } else {
      loader.classList.add("is-hidden");
      sansPdf.textContent = "Le lecteur PDF est momentanément indisponible. Les informations de la marque restent disponibles.";
      sansPdf.classList.remove("hidden");
    }
  } else {
    loader.classList.add("is-hidden");
    sansPdf.textContent = "Aucun fichier PDF n’est disponible pour cette marque. Vous pouvez consulter ses informations ci-dessus.";
    sansPdf.classList.remove("hidden");
  }

}

function afficherMessageCatalogue(message, erreur) {
  const boite = document.createElement("div");
  boite.setAttribute("role", "status");
  boite.textContent = message;
  boite.className = "inline-catalogue-message";
  document.body.appendChild(boite);
  window.setTimeout(() => boite.remove(), 5000);
}

function mettreAJourPagination() {
  const cartesParPage = window.matchMedia("(max-width: 520px)").matches ? 1 : 2;
  const nombrePages = Math.ceil(currentMarques.length / cartesParPage);
  brandsPagination.replaceChildren();
  brandsPagination.hidden = nombrePages < 2;

  for (let index = 0; index < nombrePages; index++) {
    const bouton = document.createElement("button");
    bouton.type = "button";
    bouton.className = "brands-pagination__dot";
    bouton.setAttribute("aria-label", "Afficher la page " + (index + 1));
    bouton.setAttribute("aria-current", index === 0 ? "true" : "false");
    bouton.addEventListener("click", () => {
      brandsContainer.scrollTo({
        left: index * brandsContainer.clientWidth,
        behavior: "instant"
      });
      actualiserPointPagination(index);
    });
    brandsPagination.appendChild(bouton);
  }
}

function actualiserPointPagination(index = Math.round(
  brandsContainer.scrollLeft / brandsContainer.clientWidth
)) {
  brandsPagination.querySelectorAll(".brands-pagination__dot").forEach((dot, dotIndex) => {
    dot.setAttribute("aria-current", dotIndex === index ? "true" : "false");
  });
}

brandsContainer.addEventListener("scroll", () => {
  if (brandsPagination.hidden) return;
  actualiserPointPagination();
}, { passive: true });

window.addEventListener("resize", mettreAJourPagination);

function afficherFiltresPoles(poleActif) {
  poleFilters.replaceChildren();
  POLES.forEach((pole) => {
    const bouton = document.createElement("button");
    bouton.type = "button";
    bouton.className = "pole-filter";
    bouton.textContent = pole.nom;
    bouton.setAttribute("aria-pressed", pole.id === poleActif.id ? "true" : "false");
    bouton.addEventListener("click", () => afficherMarques(pole, false));
    poleFilters.appendChild(bouton);
  });
}

// 2) Afficher les marques d'un pôle choisi
function afficherMarques(pole, faireDefiler = true) {
  selectedPoleTitle.textContent = "NOS MARQUES";
  document.getElementById("inlineCatalogue").classList.add("hidden");
  document.getElementById("brandsGallery").classList.remove("hidden");
  brandsContainer.replaceChildren();
  brandsContainer.scrollLeft = 0;
  currentMarques = pole.marques || [];
  brandsSection.classList.remove("hidden");
  afficherFiltresPoles(pole);
  if (window.CTTrackEvent) window.CTTrackEvent("pole_view", pole.nom);
  document.querySelectorAll(".catalog-nav [data-pole]").forEach((lien) => {
    const actif = lien.dataset.pole === pole.nom;
    lien.classList.toggle("is-active", actif);
    if (actif) lien.setAttribute("aria-current", "true");
    else lien.removeAttribute("aria-current");
  });

  // Suivi : pôle consulté
  if (window.SUIVI) SUIVI.ajouterAction(pole.nom + " consulté");

  currentMarques.forEach((marque, index) => {
    // Une marque peut être un texte "Yamaha" OU un objet { nom, logo, pdf }
    const nomMarque = typeof marque === "string" ? marque : marque.nom;
    const logoMarque = typeof marque === "string" ? LOGO_PAR_DEFAUT
      : (marque.logo || LOGO_PAR_DEFAUT);
    const descriptionMarque = typeof marque === "object" ? marque.description : "";
    const typesMarque = typeof marque === "object" && Array.isArray(marque.types)
      ? marque.types.map((type) => typeof type === "string"
        ? { nom: type, description: "", image: "" }
        : type).filter((type) => type && typeof type.nom === "string" && type.nom.trim() !== "")
      : [];
    const imageReference = typeof marque === "object" ? marque.imageReference : "";
    // PDF de la marque : le sien s'il existe, sinon le PDF par défaut (Yamaha)
    const pdfMarque = typeof marque === "string" ? PDF_PAR_DEFAUT
      : (marque.pdf || PDF_PAR_DEFAUT);

    const slide = document.createElement("article");
    slide.className = "brand-slide";
    const carte = document.createElement("div");
    carte.className = "brand-card";

    if (imageReference) {
      const imageFond = document.createElement("img");
      imageFond.className = "brand-card__background";
      imageFond.src = imageReference;
      imageFond.alt = "";
      imageFond.setAttribute("aria-hidden", "true");
      imageFond.onerror = () => {
        imageFond.remove();
        carte.classList.remove("brand-card--has-background");
      };
      carte.classList.add("brand-card--has-background");
      carte.appendChild(imageFond);
    }

    // Logo de la marque (repli sur le logo par défaut si l'image est introuvable)
    const logo = document.createElement("img");
    logo.className = "brand-logo";
    if (nomMarque === "BOSCH") logo.classList.add("brand-logo--bosch");
    if (/\bFOREVER\b/i.test(nomMarque)) logo.classList.add("brand-logo--forever");
    logo.src = logoMarque;
    logo.alt = nomMarque;
    if (typeof marque === "object" && marque.logoDark) {
      logo.dataset.themeLogoLight = logoMarque;
      logo.dataset.themeLogoDark = marque.logoDark;
      logo.src = document.documentElement.dataset.theme === "dark"
        ? marque.logoDark
        : logoMarque;
      document.addEventListener("ctmotors-theme-change", () => {
        logo.src = document.documentElement.dataset.theme === "dark"
          ? logo.dataset.themeLogoDark
          : logo.dataset.themeLogoLight;
      });
    }
    logo.onerror = () => { logo.onerror = null; logo.src = LOGO_PAR_DEFAUT; };

    carte.appendChild(logo);

    if (descriptionMarque) {
      const description = document.createElement("p");
      description.className = "brand-card__description";
      description.textContent = descriptionMarque;
      carte.appendChild(description);
    }

    slide.appendChild(carte);

    if (typesMarque.length > 0) {
      const ouvrirModelesMarque = () => {
        sessionStorage.setItem("modelesSelection", JSON.stringify({
          nom: nomMarque,
          marque: nomMarque,
          description: descriptionMarque || "",
          logo: logoMarque,
          imageReference: imageReference || "",
          pole: pole.nom,
          types: typesMarque
        }));
        window.location.href = "modeles.html?marque=" + encodeURIComponent(nomMarque)
          + "&pole=" + encodeURIComponent(pole.nom);
      };
      carte.classList.add("brand-card--interactive");
      carte.tabIndex = 0;
      carte.setAttribute("role", "button");
      carte.setAttribute("aria-label", "Afficher les modèles de " + nomMarque);
      carte.addEventListener("click", ouvrirModelesMarque);
      carte.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          ouvrirModelesMarque();
        }
      });
    } else {
      if (nomMarque.trim().toUpperCase() === "BOSCH") {
        carte.classList.add("brand-card--disabled");
        carte.title = "Le test drive n’est pas disponible pour Bosch.";
        carte.setAttribute("aria-label", "Test drive indisponible pour " + nomMarque);
      } else {
        const ouvrirTestDriveMarque = () => ouvrirTestDrive(marque);
        carte.classList.add("brand-card--interactive");
        carte.tabIndex = 0;
        carte.setAttribute("role", "button");
        carte.setAttribute("aria-label", "Réserver un test drive avec " + nomMarque);
        carte.addEventListener("click", ouvrirTestDriveMarque);
        carte.addEventListener("keydown", (event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            ouvrirTestDriveMarque();
          }
        });
      }
    }

    const ouvrir = () => ouvrirCatalogue(
      nomMarque,
      descriptionMarque,
      pdfMarque,
      logoMarque,
      typeof marque === "object" ? marque.logoDark : "",
      imageReference,
      pole.nom
    );
    const boutonCatalogue = document.createElement("button");
    boutonCatalogue.type = "button";
    boutonCatalogue.className = "brand-card__cta";
    boutonCatalogue.textContent = pdfMarque
      ? "Télécharger le catalogue"
      : "Découvrir la marque";
    boutonCatalogue.addEventListener("click", ouvrir);
    slide.appendChild(boutonCatalogue);

    brandsContainer.appendChild(slide);
  });
  mettreAJourPagination();

  if (faireDefiler) {
    brandsSection.scrollIntoView({ behavior: "instant", block: "start" });
  }
}

// Retour du lecteur vers les marques du même pôle.
document.getElementById("backToBrands")?.addEventListener("click", () => {
  document.getElementById("inlineCatalogue")?.classList.add("hidden");
  document.getElementById("brandsGallery")?.classList.remove("hidden");
  brandsSection.scrollIntoView({ behavior: "instant", block: "start" });
});

// const requestedPoleName = new URLSearchParams(window.location.search).get("pole");
// const requestedPole = POLES.find((pole) => pole.nom === requestedPoleName);
// if (requestedPole) afficherMarques(requestedPole);
async function chargerPoles() {
  try {
    if (window.location.protocol === "file:") {
      throw new Error("Ouvrez la page via http://localhost/CTmotors.catalogue/liste-pole.html, pas depuis un fichier local.");
    }

    const response = await fetch("../backend/catalogues-api.php", { cache: "no-store" });
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Erreur HTTP " + response.status);
    }
    if (!data || !Array.isArray(data.poles)) {
      throw new Error("La réponse de l'API ne contient pas la liste des pôles.");
    }

    POLES = data.poles;
    polesContainer.replaceChildren();

    if (POLES.length === 0) {
      polesContainer.textContent = "Aucun pôle disponible pour le moment.";
      return;
    }

    POLES.forEach((pole) => {
      const bouton = document.createElement("button");
      bouton.className = "pole-button";
      const icone = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      icone.setAttribute("viewBox", "0 0 24 24");
      icone.setAttribute("aria-hidden", "true");
      icone.innerHTML = iconePourPole(pole.nom);

      const iconeConteneur = document.createElement("span");
      iconeConteneur.className = "pole-button__icon";
      iconeConteneur.appendChild(icone);

      const nom = document.createElement("span");
      nom.className = "pole-button__name";
      nom.textContent = pole.nom;

      bouton.append(iconeConteneur, nom);
      if (pole.description) {
        const description = document.createElement("span");
        description.className = "pole-button__description";
        description.textContent = pole.description;
        bouton.appendChild(description);
      }
      bouton.addEventListener("click", () => afficherMarques(pole));
      polesContainer.appendChild(bouton);
    });
    afficherNavigationPoles();

    const requestedPoleName = new URLSearchParams(window.location.search).get("pole");
    const requestedPole = POLES.find((pole) => pole.nom === requestedPoleName);
    afficherMarques(requestedPole || POLES[0], Boolean(requestedPole));
  } catch (error) {
    console.error("Impossible de charger les pôles et catalogues :", error);
    polesContainer.textContent =
      "Impossible de charger les pôles et catalogues. " + error.message;
  }
}

chargerPoles();

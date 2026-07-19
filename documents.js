import { auth } from "./firebase-config.js";

const defaultDocs = [
  { title: "Les quatre accords toltèques", link: "Documents N/don-miguel-ruiz-les-quatre-accords-tolteques.pdf", local: true },
  { title: "L’ego et ses impacts dans notre quotidien", link: "Documents N/L’ego et ses réels impacts dans notre quotidien.pdf", local: true },
  { title: "Le pouvoir de la pensée positive", link: "Documents N/Le pouvoir de la pensée positive.pdf", local: true },
  { title: "Les 7 habitudes — Stephen Covey", link: "Documents N/Les 7 habitudes – Stephen Covey.pdf", local: true }
];

function readDocs() {
  try {
    const stored = localStorage.getItem("nexeraDocuments");
    return stored ? JSON.parse(stored) : [...defaultDocs];
  } catch {
    return [...defaultDocs];
  }
}

function saveDocs(docs) {
  localStorage.setItem("nexeraDocuments", JSON.stringify(docs));
}

// Vérification rapide de l'état connecté
function estMembre() {
  return auth.currentUser !== null;
}

function renderDocs() {
  const container = document.getElementById("documentList");
  if (!container) return;

  const docs = readDocs();
  container.innerHTML = "";

  docs.forEach((item, index) => {
    const article = document.createElement("article");
    article.className = "card document-card";

    const info = document.createElement("div");
    info.className = "document-info";

    const title = document.createElement("h3");
    title.textContent = item.title;

    const meta = document.createElement("p");
    meta.textContent = item.local ? "Ressource de la bibliothèque NeXera" : "Lien ajouté par un membre";

    info.append(title, meta);

    const actions = document.createElement("div");
    actions.className = "document-actions";

    const download = document.createElement("a");
    download.className = "btn btn-secondary";
    download.textContent = "Ouvrir";
    download.href = item.link; // Accès direct au lien propre
    download.target = "_blank";
    download.rel = "noopener";

    actions.append(download);

    // SÉCURITÉ : Le bouton Supprimer n'est créé et visible QUE pour les membres connectés
    if (estMembre()) {
      const remove = document.createElement("button");
      remove.className = "btn btn-danger";
      remove.textContent = "Supprimer";
      remove.addEventListener("click", () => {
        const next = readDocs();
        next.splice(index, 1);
        saveDocs(next);
        renderDocs();
      });
      actions.append(remove);
    }

    article.append(info, actions);
    container.appendChild(article);
  });
}

// SÉCURISATION ET ENREGISTREMENT DU FORMULAIRE VIA URL
document.getElementById("docForm")?.addEventListener("submit", (event) => {
  event.preventDefault();

  if (!estMembre()) {
    alert("Action refusée. Vous devez être connecté et membre pour ajouter un document.");
    return;
  }

  const titleInput = document.getElementById("docTitle");
  const urlInput = document.getElementById("docUrl");
  const title = titleInput.value.trim();
  const link = urlInput.value.trim();

  if (!title || !link) return;

  const docs = readDocs();
  docs.push({
    title,
    link, // Stocke l'URL de la ressource
    local: false
  });

  saveDocs(docs);
  titleInput.value = "";
  urlInput.value = "";
  renderDocs();
  alert("Lien ajouté à la bibliothèque avec succès !");
});

// GESTION DYNAMIQUE DE L'AFFICHAGE EN FONCTION DE LA CONNEXION
auth.onAuthStateChanged((user) => {
  const formSection = document.querySelector("[data-auth-only]");
  
  if (user) {
    if (formSection) {
      formSection.style.display = "block";
      formSection.style.opacity = "1";
    }
  } else {
    if (formSection) {
      formSection.style.display = "none";
    }
  }
  
  renderDocs();
});

window.addEventListener("DOMContentLoaded", renderDocs);
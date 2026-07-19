import { db, auth } from "./firebase-config.js";

export function renderShell(activePage = "") {
  const header = document.querySelector("[data-site-header]");
  const footer = document.querySelector("[data-site-footer]");

  if (header) {
    header.innerHTML = `
      <header class="site-header">
        <nav class="navbar" aria-label="Navigation principale">
          <a class="brand" href="index.html">
            <span class="brand-mark">N</span>
            <span>NeXera</span>
          </a>

          <button class="nav-toggle" id="navToggle" aria-label="Ouvrir le menu">☰</button>

          <ul class="nav-links" id="navLinks">
            <li><a class="${activePage === "home" ? "active" : ""}" href="index.html">Accueil</a></li>
            <li><a class="${activePage === "about" ? "active" : ""}" href="about.html">À propos</a></li>
            <li><a class="${activePage === "documents" ? "active" : ""}" href="document2.html">Documents</a></li>
            <li><a class="${activePage === "challenges" ? "active" : ""}" href="challenge.html">Défis</a></li>
            <li><a class="${activePage === "dashboard" ? "active" : ""}" href="dashboard.html">Dashboard</a></li>
            <li><a href="auth.html" id="nav-auth">Connexion</a></li>
            <li><button id="theme-toggle" type="button" aria-label="Changer de thème">☀️</button></li>
            <li><button id="lang-toggle" type="button">🇭🇹 Kreyòl</button></li>
          </ul>
        </nav>
      </header>
    `;
  }

  if (footer) {
    footer.innerHTML = `
      <footer class="site-footer">
        <p>© 2026 NeXera — Apprendre, pratiquer, progresser.</p>
      </footer>
    `;
  }

  // 1. Gestion du menu Mobile Toggle
  const navToggle = document.getElementById("navToggle");
  const navLinks = document.getElementById("navLinks");

  navToggle?.addEventListener("click", () => {
    navLinks?.classList.toggle("open");
  });

  // 2. Initialisation immédiate du thème dès l'injection du Header
  const themeToggle = document.getElementById("theme-toggle");
  if (themeToggle) {
    const currentTheme = localStorage.getItem("theme") || "dark";
    document.documentElement.setAttribute("data-theme", currentTheme);
    themeToggle.innerText = currentTheme === "dark" ? "🌙" : "☀️";
    
    // On recrée l'écouteur ici pour être sûr qu'il réagisse au clic instantanément
    themeToggle.addEventListener("click", () => {
      let theme = document.documentElement.getAttribute("data-theme");
      let newTheme = theme === "dark" ? "light" : "dark";
      
      document.documentElement.setAttribute("data-theme", newTheme);
      localStorage.setItem("theme", newTheme);
      themeToggle.innerText = newTheme === "dark" ? "🌙" : "☀️";
    });
  }
}
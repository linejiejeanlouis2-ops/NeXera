// Enpòte referans baz de done a soti nan fichiye konfigirasyon an
import { db, auth } from "./firebase-config.js";
import { doc, setDoc, getDoc, updateDoc } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";

// rann fonksyon yo disponib pou HTML la piske se yon "module" li ye kounye a
window.completeChallenge = completeChallenge;
window.lifeChoice = lifeChoice;
window.saveJournal = saveJournal;
window.loadJournal = loadJournal;
window.newQuestion = newQuestion;
window.addDocument = addDocument;
window.deleteDocument = deleteDocument;
window.toggleLanguage = toggleLanguage;

// Variables globales pour stocker l'état de l'utilisateur connecté
let currentUserId = null;
let xp = 0;
let level = 1;
let progressCount = 0;
let lastChallengeDate = null; // Stockera la date de dernière validation

// ==================== 0. GESTION DE L'AUTHENTIFICATION EN TEMPS RÉEL ====================
onAuthStateChanged(auth, async (user) => {
    const authBtn = document.getElementById("nav-auth");
    const docFormSection = document.getElementById("docFormSection"); // Pense à ajouter cet ID autour de ton formulaire d'ajout de doc
    const challengeSection = document.getElementById("challengeSection"); // Pense à ajouter cet ID autour de la progression/bouton challenge

    if (user) {
        console.log("Utilisateur connecté :", user.email);
        currentUserId = user.uid; 
        
        // 1. Modifier le bouton du menu en "Déconnexion" avec demande de confirmation
        if (authBtn) {
            authBtn.innerText = "Déconnexion";
            authBtn.href = "#"; 
            authBtn.onclick = (e) => {
                e.preventDefault();
                
                // Boîte de dialogue de confirmation native
                const confirmation = confirm("Voulez-vous vraiment vous déconnecter ?");
                
                // Si l'utilisateur clique sur OK, on déconnecte
                if (confirmation) {
                    signOut(auth).then(() => {
                        window.location.href = "index.html"; 
                    }).catch((error) => {
                        console.error("Erreur lors de la déconnexion :", error);
                    });
                }
                // Si non, rien ne se passe, il reste sur la page connecté
            };
        }

        // Afficher le formulaire d'ajout de documents et la zone de challenges
        if (docFormSection) docFormSection.style.display = "block";
        if (challengeSection) challengeSection.style.display = "block";

        // 2. Charger les données d'XP, de Niveau et de Progression depuis le Cloud
        const userDocRef = doc(db, "users", currentUserId);
        try {
            const userDocSnap = await getDoc(userDocRef);
            if (userDocSnap.exists()) {
                const data = userDocSnap.data();
                xp = data.xp !== undefined ? data.xp : 0;
                level = data.level !== undefined ? data.level : 1;
                progressCount = data.challengeProgress !== undefined ? data.challengeProgress : 0;
                lastChallengeDate = data.lastChallengeDate !== undefined ? data.lastChallengeDate : null;
            } else {
                xp = 0;
                level = 1;
                progressCount = 0;
                lastChallengeDate = null;
                await setDoc(userDocRef, {
                    email: user.email,
                    xp: xp,
                    level: level,
                    challengeProgress: progressCount,
                    lastChallengeDate: lastChallengeDate
                });
            }
            updateXPDisplay();
        } catch (error) {
            console.error("Erreur lors de la récupération du profil utilisateur :", error);
        }

        if (document.getElementById("journalDisplay")) {
            loadJournal();
        }
    } else {
        console.log("Aucun utilisateur connecté.");
        currentUserId = null;
        xp = 0;
        level = 1;
        progressCount = 0;
        lastChallengeDate = null;
        
        if (authBtn) {
            authBtn.innerText = "Connexion";
            authBtn.href = "auth.html";
            authBtn.onclick = null;
        }

        // Cacher le formulaire de document et la zone challenge pour les visiteurs
        if (docFormSection) docFormSection.style.display = "none";
        if (challengeSection) challengeSection.style.display = "none";

        if (window.location.pathname.includes("dashboard.html")) {
            window.location.href = "auth.html";
        }
    }
});

// ==================== 1. JESTYON XP AK NIVO ====================
function updateXPDisplay() {
    const xpDisplay = document.getElementById("xpDisplay");
    const levelDisplay = document.getElementById("levelDisplay");
    const progress = document.getElementById("progress");
    if (xpDisplay) xpDisplay.innerText = "XP: " + xp;
    if (levelDisplay) {
        let rank = "Beginner";
        if (level >= 5) rank = "Champion du Mindset";
        else if (level >= 3) rank = "Disciple Discipliné";
        
        levelDisplay.innerText = "Niveau: " + level + " (" + rank + ")";
    }
    if (progress) progress.innerText = progressCount + "/7";
}

async function syncXPToCloud() {
    if (!currentUserId) return;
    try {
        const userDocRef = doc(db, "users", currentUserId);
        await updateDoc(userDocRef, {
            xp: xp,
            level: level,
            challengeProgress: progressCount,
            lastChallengeDate: lastChallengeDate // On synchronise aussi la date
        });
    } catch (error) {
        console.error("Erreur lors de la synchronisation de l'XP :", error);
    }
}

// ==================== 2. CHALLENGE 7 JOURS (AVEC ZONE DE BLOCAGE 24H) ====================
async function completeChallenge() {
    if (!currentUserId) {
        alert("Veuillez vous connecter pour participer aux challenges !");
        return;
    }

    // --- VÉRIFICATION DU DÉLAI DE 24 HEURES ---
    const now = new Date().getTime();
    if (lastChallengeDate) {
        const lastTime = new Date(lastChallengeDate).getTime();
        const differenceHours = (now - lastTime) / (1000 * 60 * 60); // Convertir en heures

        if (differenceHours < 24) {
            const hoursRemaining = Math.ceil(24 - differenceHours);
            alert(`⏳ Doucement ! Vous devez attendre encore environ ${hoursRemaining} heure(s) avant de valider votre prochaine journée.`);
            return;
        }
    }

    if (progressCount < 7) {
        progressCount++;
        xp += 20;
        
        if (progressCount === 7) {
            level++;
            xp += 100;
            alert("Félicitations ! Vous avez terminé le challenge de 7 jours ! 🎉 +100 XP Bonus !");
            progressCount = 0;
        } else {
            alert("Jour validé ! Continuez comme ça ! 💪 +20 XP");
        }
        
        lastChallengeDate = new Date().toISOString(); // On met à jour l'heure de validation
        updateXPDisplay();
        await syncXPToCloud(); 
    }
}

// ==================== 3. MINI GAME : CHOIX DE VIE ====================
async function lifeChoice(choice) {
    const gameResult = document.getElementById("gameResult");
    if (!gameResult) return;
    if (choice === 'retry') {
        gameResult.style.color = "#4caf50";
        gameResult.innerText = "Excellent choix ! L'échec est une leçon. Vous gagnez +10 XP pour votre persévérance !";
        xp += 10;
        updateXPDisplay();
        await syncXPToCloud(); 
    } else if (choice === 'quit') {
        gameResult.style.color = "#f44336";
        gameResult.innerText = "Dommage... L'abandon n'est pas une option chez NeXera. Relevez-vous !";
    }
}

// ==================== 4. JOURNAL INTIME (CLOUDFIRESTORE ☁️) ====================
async function saveJournal() {
    if (!currentUserId) {
        alert("Veuillez vous connecter pour sauvegarder vos pensées !");
        return;
    }

    const journalInput = document.getElementById("journalInput");
    if (journalInput && journalInput.value.trim() !== "") {
        const textToSave = journalInput.value;
        
        try {
            await setDoc(doc(db, "journals", currentUserId), {
                texte: textToSave,
                dateModification: new Date().toISOString()
            });
            
            alert("Vos pensées ont été sauvegardées dans le Cloud ! ☁️📝");
            journalInput.value = "";
            loadJournal();
        } catch (error) {
            console.error("Erreur Cloud : ", error);
            alert("Erreur lors de la sauvegarde sur le Cloud.");
        }
    } else {
        alert("Veuillez écrire quelque chose avant de sauvegarder !");
    }
}

async function loadJournal() {
    const journalDisplay = document.getElementById("journalDisplay");
    if (!journalDisplay) return;
    if (!currentUserId) {
        journalDisplay.innerText = "Veuillez vous connecter pour voir vos écrits.";
        return;
    }

    try {
        const docRef = doc(db, "journals", currentUserId);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
            const savedText = docSnap.data().texte;
            journalDisplay.innerHTML = "<strong>Dernier écrit (Cloud) :</strong><br>" + savedText;
        } else {
            journalDisplay.innerText = "Aucun écrit enregistré dans le Cloud pour le moment.";
        }
    } catch (error) {
        console.error("Erreur de lecture Cloud : ", error);
        journalDisplay.innerText = "Erreur lors du chargement depuis le Cloud.";
    }
}

// ==================== 5. QUESTIONS INTROSPECTIVES ====================
const questions = [
    "Quelle est ta plus grande force aujourd'hui ?",
    "Si tu devais changer une seule habitude demain, ce serait quoi ?",
    "Qu'est-ce qui te bloque le plus pour atteindre tes objectifs ?",
    "Décris une réussite récente dont tu es fier.",
    "Comment réagis-tu face à un échec imprévu ?"
];

function newQuestion() {
    const questionBox = document.getElementById("questionBox");
    const answerBox = document.getElementById("answerBox");
    
    if (questionBox) {
        const randomIndex = Math.floor(Math.random() * questions.length);
        questionBox.innerText = questions[randomIndex];
        if (answerBox) answerBox.value = "";
    }
}

// ==================== 6. JESTYON DOKIMAN ====================
const defaultDocs = [
    { title: "Les quatre accords Toltèques", link: "Documents N/don-miguel-ruiz-les-quatre-accords-tolteques.pdf", isLocalAsset: true },
    { title: "L'ego et ses réels impacts dans notre quotidien", link: "Documents N/L'ego et ses réels impacts dans notre quotidien.pdf", isLocalAsset: true },
    { title: "Be curieux pas critique", link: "Documents N/Be_curieux_pas_critique.pdf", isLocalAsset: true },
    { title: "Le pouvoir de la pensée positive", link: "Documents N/Le pouvoir de la pensée positive.pdf", isLocalAsset: true },
    { title: "Les 7 habitudes - Stephen Covey", link: "Documents N/Les 7 habitudes - Stephen Covey.pdf", isLocalAsset: true },
    { title: "Présentation - Habitudes - 20s", link: "Documents N/Presentation - Habitudes - 20s.pdf", isLocalAsset: true },
    { title: "Présentation Lao Tse - Santé mentale", link: "Documents N/Présentation Lao Tse - Santé mentale.pdf", isLocalAsset: true },
    { title: "Présentation sur les 4 accords toltèques", link: "Documents N/Présentation sur les 4 accords toltèques.pdf", isLocalAsset: true },
    { title: "Presentation - The savage narrator", link: "Documents N/Presentation- The savage narrator.pdf", isLocalAsset: true },
    { title: "Prezante sante mantal", link: "Documents N/Prezante-sante-mantal.pdf", isLocalAsset: true }
];

function loadDocuments() {
    const documentList = document.getElementById("documentList");
    if (!documentList) return;
    let savedDocs = localStorage.getItem("nexeraDocuments");
    let docs = savedDocs ? JSON.parse(savedDocs) : defaultDocs;
    documentList.innerHTML = "";
    if (docs.length === 0) {
        documentList.innerHTML = "<p>Aucun document disponible.</p>";
        return;
    }
    const ul = document.createElement("ul");
    ul.style.listStyleType = "none";
    ul.style.padding = "0";
    docs.forEach((doc, index) => {
        const li = document.createElement("li");
        li.style.marginBottom = "15px";
        li.style.padding = "10px";
        li.style.borderBottom = "1px solid #444";
        li.style.display = "flex";
        li.style.justifyContent = "space-between";
        li.style.alignItems = "center";
        const fileLink = doc.isLocalAsset ? doc.link : doc.data;
        li.innerHTML = `
            <a href="${fileLink}" download="${doc.title}" target="_blank" style="color: #f1c40f; text-decoration: none; font-weight: bold;">📄 ${doc.title}</a>
            <button onclick="deleteDocument(${index})" style="background: red; color: white; border: none; padding: 5px 10px; border-radius: 3px; cursor: pointer;">Supprimer</button>
        `;
        ul.appendChild(li);
    });
    documentList.appendChild(ul);
}

function addDocument(event) {
    event.preventDefault();
    const titleInput = document.getElementById("docTitle");
    const fileInput = document.getElementById("docFile");
    if (!titleInput || !fileInput || fileInput.files.length === 0) {
        alert("Veuillez donner un titre et sélectionner un fichier !");
        return;
    }
    const title = titleInput.value.trim();
    const file = fileInput.files[0];
    const reader = new FileReader();
    reader.onload = function(e) {
        const fileData = e.target.result;
        let savedDocs = localStorage.getItem("nexeraDocuments");
        let docs = savedDocs ? JSON.parse(savedDocs) : [...defaultDocs];
        docs.push({ title: title, data: fileData, isLocalAsset: false });
        localStorage.setItem("nexeraDocuments", JSON.stringify(docs));
        titleInput.value = "";
        fileInput.value = "";
        loadDocuments();
        alert("Fichier ajouté avec succès ! 🎉");
    };
    reader.readAsDataURL(file);
}

function deleteDocument(index) {
    let savedDocs = localStorage.getItem("nexeraDocuments");
    let docs = savedDocs ? JSON.parse(savedDocs) : [...defaultDocs];
    docs.splice(index, 1);
    localStorage.setItem("nexeraDocuments", JSON.stringify(docs));
    loadDocuments();
}

// ==================== 7. COMMUTATEUR DE THÈME (TOUT PAJ) ====================
function initTheme() {
    const themeToggle = document.getElementById("theme-toggle");
    if (!themeToggle) return;
    const currentTheme = localStorage.getItem("theme") || "dark";
    document.documentElement.setAttribute("data-theme", currentTheme);
    themeToggle.innerText = currentTheme === "dark" ? "🌙" : "☀️";
    
    themeToggle.addEventListener("click", () => {
        let theme = document.documentElement.getAttribute("data-theme");
        let newTheme = theme === "dark" ? "light" : "dark";
        
        document.documentElement.setAttribute("data-theme", newTheme);
        localStorage.setItem("theme", newTheme);
        themeToggle.innerText = newTheme === "dark" ? "🌙" : "☀️";
    });
}

// ==================== 8. SYSTÈME DE STREAKS ====================
function updateStreak() {
    const today = new Date().toDateString();
    const lastLogin = localStorage.getItem("lastLoginDate");
    let streak = parseInt(localStorage.getItem("streak")) || 0;
    if (lastLogin) {
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        
        if (lastLogin === today) {
            // Pas d'action
        } else if (lastLogin === yesterday.toDateString()) {
            streak++;
            localStorage.setItem("streak", streak);
            localStorage.setItem("lastLoginDate", today);
        } else {
            streak = 1;
            localStorage.setItem("streak", streak);
            localStorage.setItem("lastLoginDate", today);
        }
    } else {
        streak = 1;
        localStorage.setItem("streak", streak);
        localStorage.setItem("lastLoginDate", today);
    }
    const streakDisplay = document.getElementById("streakDisplay");
    if (streakDisplay) {
        streakDisplay.innerHTML = `🔥 Série de <strong>${streak}</strong> jour(s) consécutif(s) !`;
    }
}

// ==================== 9. SYSTÈME DE TRADUCTION (FR / HT) ====================
const translations = {
    fr: {
        welcome: "Bienvenue sur NeXera",
        evolution: "Ton évolution commence ici.",
        motto: "Lire, Réfléchir, grandir",
        manageRes: "Gérez et ajoutez vos ressources, PDF ou articles ci-dessous.",
        addRes: "➕ Ajouter une nouvelle ressource",
        btnRes: "Ajouter la ressource",
        quote: "Connaissance est la seule chose qui multiplie quand on la partage !",
        btnDay: "Valider journee",
        dashWelcome: "Votre Progression Personnelle",
        dashMotto: "Mesurez vos efforts et visualisez votre croissance."
    },
    ht: {
        welcome: "Byenveni sou NeXera",
        evolution: "Evolisyon w lan kòmanse isit la.",
        motto: "Li, Reflechi, Grandi",
        manageRes: "Manije epi ajoute resous ou yo, PDF oubyen atik anba a.",
        addRes: "➕ Ajoute yon nouvo resous",
        btnRes: "Ajoute resous la",
        quote: "Konesans se sèl bagay ki miltipliye lè nou pataje l !",
        btnDay: "Valide jounen an",
        dashWelcome: "Progresyon Pèsonèl Ou",
        dashMotto: "Mezire efò w yo epi gade kijan w ap grandi."
    }
};

function toggleLanguage() {
    let currentLang = localStorage.getItem("lang") || "fr";
    let nextLang = currentLang === "fr" ? "ht" : "fr";
    localStorage.setItem("lang", nextLang);
    applyLanguage(nextLang);
}

function applyLanguage(lang) {
    const btn = document.getElementById("lang-toggle");
    if (btn) btn.innerText = lang === "fr" ? "🇭🇹 Kreyòl" : "🇫🇷 Français";

    const t = translations[lang];
    const elWelcome = document.querySelector(".hero h2 b");
    const elEvolution = document.querySelector(".hero p:nth-of-type(1)");
    const elMotto = document.querySelector(".hero p:nth-of-type(2)");
    const elManage = document.querySelector(".main-container p");
    const elAddRes = document.querySelector(".section h3");
    const elBtnRes = document.querySelector("#docForm button");
    const elQuote = document.querySelector(".card h3");
    const elBtnDay = document.querySelector("button[onclick='completeChallenge()']");
    const elDashWelcome = document.getElementById("dashWelcome");
    const elDashMotto = document.getElementById("dashMotto");

    if (elDashWelcome) elDashWelcome.innerText = t.dashWelcome;
    if (elDashMotto) elDashMotto.innerText = t.dashMotto;
    if (elWelcome) elWelcome.innerText = t.welcome;
    if (elEvolution) elEvolution.innerText = t.evolution;
    if (elMotto) elMotto.innerText = t.motto;
    if (elManage) elManage.innerText = t.manageRes;
    if (elAddRes) elAddRes.innerText = t.addRes;
    if (elBtnRes) elBtnRes.innerText = t.btnRes;
    if (elQuote) elQuote.innerText = t.quote;
    if (elBtnDay) elBtnDay.innerText = t.btnDay;
}

// ==================== INITIALISATION ====================
window.addEventListener("DOMContentLoaded", () => {
    if (document.getElementById("documentList")) loadDocuments();
    initTheme();
    updateStreak();
    
    let savedLang = localStorage.getItem("lang") || "fr";
    applyLanguage(savedLang);
});
import { db, auth } from "./firebase-config.js";
import { doc, setDoc, getDoc, updateDoc } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";

// Rendre les fonctions accessibles pour le HTML
window.completeChallenge = completeChallenge;
window.lifeChoice = lifeChoice;
window.saveJournal = saveJournal;
window.loadJournal = loadJournal;
window.newQuestion = newQuestion;
window.addDocument = addDocument;
window.deleteDocument = deleteDocument;
window.toggleLanguage = toggleLanguage;

let currentUserId = null;
let xp = 0;
let level = 1;
let progressCount = 0;
let lastChallengeDate = null;
let isLogoutListenerAdded = false;

// ==================== 0. GESTION DE L'AUTHENTIFICATION ====================
onAuthStateChanged(auth, async (user) => {
    const authBtn = document.getElementById("nav-auth");
    const docFormSection = document.getElementById("docFormSection"); 
    const challengeSection = document.getElementById("challengeSection"); 

    if (user) {
        console.log("Utilisateur connecté :", user.email);
        currentUserId = user.uid; 
        
        if (authBtn) {
            authBtn.innerText = "Déconnexion";
            authBtn.href = "#"; 
            authBtn.onclick = null; 

            if (!isLogoutListenerAdded) {
                authBtn.addEventListener("click", async (e) => {
                    e.preventDefault();
                    e.stopPropagation(); 
                    
                    const confirmation = confirm("Voulez-vous vraiment vous déconnecter ?");
                    if (confirmation) {
                        try {
                            await signOut(auth);
                            window.location.reload(); 
                        } catch (error) {
                            console.error("Erreur lors de la déconnexion :", error);
                        }
                    }
                });
                isLogoutListenerAdded = true;
            }
        }

        if (docFormSection) docFormSection.style.display = "block";
        if (challengeSection) challengeSection.style.display = "block";

        // Charger les données de l'utilisateur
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
                await setDoc(userDocRef, {
                    email: user.email,
                    xp: 0,
                    level: 1,
                    challengeProgress: 0,
                    lastChallengeDate: null
                });
            }
            updateXPDisplay();
        } catch (error) {
            console.error("Erreur profil :", error);
        }

        if (document.getElementById("journalDisplay")) loadJournal();
    } else {
        currentUserId = null;
        if (authBtn) {
            authBtn.innerText = "Connexion";
            authBtn.href = "auth.html";
            authBtn.onclick = null;
            isLogoutListenerAdded = false; 
        }
        if (docFormSection) docFormSection.style.display = "none";
        if (challengeSection) challengeSection.style.display = "none";
    }
});

// ==================== TOUTES LES AUTRES FONCTIONS DE GESTION ====================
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
        await updateDoc(doc(db, "users", currentUserId), {
            xp: xp,
            level: level,
            challengeProgress: progressCount,
            lastChallengeDate: lastChallengeDate 
        });
    } catch (error) {
        console.error("Erreur synchro XP :", error);
    }
}

async function completeChallenge() {
    if (!currentUserId) { alert("Veuillez vous connecter !"); return; }
    const now = new Date().getTime();
    if (lastChallengeDate) {
        const differenceHours = (now - new Date(lastChallengeDate).getTime()) / (1000 * 60 * 60); 
        if (differenceHours < 24) {
            alert(`⏳ Attendez encore ${Math.ceil(24 - differenceHours)} heure(s).`);
            return;
        }
    }
    if (progressCount < 7) {
        progressCount++; xp += 20;
        if (progressCount === 7) { level++; xp += 100; alert("Challenge terminé ! 🎉 +100 XP !"); progressCount = 0; }
        else { alert("Jour validé ! 💪 +20 XP"); }
        lastChallengeDate = new Date().toISOString(); 
        updateXPDisplay(); await syncXPToCloud(); 
    }
}

async function lifeChoice(choice) {
    const gameResult = document.getElementById("gameResult");
    if (!gameResult) return;
    if (choice === 'retry') {
        gameResult.style.color = "#4caf50"; gameResult.innerText = "Excellent choix ! +10 XP";
        xp += 10; updateXPDisplay(); await syncXPToCloud(); 
    } else if (choice === 'quit') {
        gameResult.style.color = "#f44336"; gameResult.innerText = "L'abandon n'est pas une option !";
    }
}

async function saveJournal() {
    if (!currentUserId) return;
    const input = document.getElementById("journalInput");
    if (input && input.value.trim() !== "") {
        try {
            await setDoc(doc(db, "journals", currentUserId), { texte: input.value, dateModification: new Date().toISOString() });
            alert("Sauvegardé ! ☁️"); input.value = ""; loadJournal();
        } catch (e) { console.error(e); }
    }
}

async function loadJournal() {
    const display = document.getElementById("journalDisplay");
    if (!display || !currentUserId) return;
    try {
        const snap = await getDoc(doc(db, "journals", currentUserId));
        display.innerHTML = snap.exists() ? "<strong>Dernier écrit :</strong><br>" + snap.data().texte : "Aucun écrit.";
    } catch (e) { console.error(e); }
}

const questions = ["Quelle est ta force ?", "Quelle habitude changer ?", "Qu'est-ce qui te bloque ?", "Décris une réussite."];
function newQuestion() {
    const box = document.getElementById("questionBox");
    if (box) box.innerText = questions[Math.floor(Math.random() * questions.length)];
}

const defaultDocs = [{ title: "Les quatre accords Toltèques", link: "Documents N/don-miguel-ruiz-les-quatre-accords-tolteques.pdf", isLocalAsset: true }];
function loadDocuments() {
    const list = document.getElementById("documentList"); if (!list) return;
    let docs = localStorage.getItem("nexeraDocuments") ? JSON.parse(localStorage.getItem("nexeraDocuments")) : defaultDocs;
    list.innerHTML = "";
    docs.forEach((doc, index) => {
        const li = document.createElement("li");
        li.innerHTML = `<a href="${doc.isLocalAsset ? doc.link : doc.data}" target="_blank">📄 ${doc.title}</a> <button onclick="deleteDocument(${index})">Supprimer</button>`;
        list.appendChild(li);
    });
}
function addDocument(event) {
    event.preventDefault();
    const title = document.getElementById("docTitle")?.value.trim();
    const file = document.getElementById("docFile")?.files[0];
    if (!title || !file) return;
    const reader = new FileReader();
    reader.onload = function(e) {
        let docs = localStorage.getItem("nexeraDocuments") ? JSON.parse(localStorage.getItem("nexeraDocuments")) : [...defaultDocs];
        docs.push({ title: title, data: e.target.result, isLocalAsset: false });
        localStorage.setItem("nexeraDocuments", JSON.stringify(docs));
        loadDocuments();
    };
    reader.readAsDataURL(file);
}
function deleteDocument(index) {
    let docs = JSON.parse(localStorage.getItem("nexeraDocuments") || "[]");
    docs.splice(index, 1); localStorage.setItem("nexeraDocuments", JSON.stringify(docs)); loadDocuments();
}

function initTheme() {
    const toggle = document.getElementById("theme-toggle"); if (!toggle) return;
    let theme = localStorage.getItem("theme") || "dark";
    document.documentElement.setAttribute("data-theme", theme);
    toggle.addEventListener("click", () => {
        theme = theme === "dark" ? "light" : "dark";
        document.documentElement.setAttribute("data-theme", theme);
        localStorage.setItem("theme", theme);
    });
}

function updateStreak() {
    const today = new Date().toDateString();
    let streak = parseInt(localStorage.getItem("streak")) || 1;
    const display = document.getElementById("streakDisplay");
    if (display) display.innerHTML = `🔥 Série de <strong>${streak}</strong> jour(s) !`;
    localStorage.setItem("lastLoginDate", today);
}

const translations = {
    fr: { welcome: "Bienvenue sur NeXera", evolution: "Ton évolution commence ici.", btnDay: "Valider journée" },
    ht: { welcome: "Byenveni sou NeXera", evolution: "Evolisyon w lan kòmanse isit la.", btnDay: "Valide jounen an" }
};
function toggleLanguage() {
    let lang = localStorage.getItem("lang") === "fr" ? "ht" : "fr";
    localStorage.setItem("lang", lang); applyLanguage(lang);
}
function applyLanguage(lang) {
    const t = translations[lang];
    if (document.querySelector(".hero h2 b")) document.querySelector(".hero h2 b").innerText = t.welcome;
}

window.addEventListener("DOMContentLoaded", () => {
    if (document.getElementById("documentList")) loadDocuments();
    initTheme(); updateStreak(); applyLanguage(localStorage.getItem("lang") || "fr");
});
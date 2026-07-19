import { db, auth } from "./firebase-config.js";
import { doc, setDoc, getDoc, updateDoc } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";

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

// ==================== 0. SÉCURITÉ DASHBOARD ====================
onAuthStateChanged(auth, async (user) => {
    const authBtn = document.getElementById("nav-auth");

    if (user) {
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
                            window.location.href = "index.html"; // Redirection après déconnexion
                        } catch (error) {
                            console.error(error);
                        }
                    }
                });
                isLogoutListenerAdded = true;
            }
        }

        // Charger l'XP
        const userDocRef = doc(db, "users", currentUserId);
        const userDocSnap = await getDoc(userDocRef);
        if (userDocSnap.exists()) {
            const data = userDocSnap.data();
            xp = data.xp || 0; level = data.level || 1; progressCount = data.challengeProgress || 0;
        }
        updateXPDisplay();
        if (document.getElementById("journalDisplay")) loadJournal();
    } else {
        // Personne n'est connecté -> Expulsion immédiate vers la page de connexion
        window.location.href = "auth.html";
    }
});

// (Insérer ici les mêmes fonctions d'affichage secondaires si nécessaire : updateXPDisplay, loadJournal, etc.)
function updateXPDisplay() {
    const xpDisplay = document.getElementById("xpDisplay");
    const levelDisplay = document.getElementById("levelDisplay");
    if (xpDisplay) xpDisplay.innerText = "XP: " + xp;
    if (levelDisplay) levelDisplay.innerText = "Niveau: " + level;
}
function loadJournal() {}
function completeChallenge() {}
function lifeChoice() {}
function saveJournal() {}
function newQuestion() {}
function addDocument() {}
function deleteDocument() {}
function toggleLanguage() {}
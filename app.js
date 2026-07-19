import { db, auth } from "./firebase-config.js";
import { doc, setDoc, getDoc, updateDoc } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";

let currentUserId = null;
let xp = 0;
let level = 1;
let progressCount = 0;
let isLogoutListenerAdded = false;

// ==================== AUTHENTIFICATION ET SÉCURITÉ ====================
onAuthStateChanged(auth, async (user) => {
    const authBtn = document.getElementById("nav-auth");

    if (user) {
        currentUserId = user.uid;

        // Bouton de déconnexion
        if (authBtn) {
            authBtn.innerText = "Déconnexion";
            authBtn.href = "#";
            authBtn.onclick = null;
            if (!isLogoutListenerAdded) {
                authBtn.addEventListener("click", async (e) => {
                    e.preventDefault();
                    if (confirm("Voulez-vous vraiment vous déconnecter ?")) {
                        await signOut(auth);
                        window.location.href = "index.html";
                    }
                });
                isLogoutListenerAdded = true;
            }
        }

        // Récupération des données Firestore
        const userDocRef = doc(db, "users", currentUserId);
        try {
            const userDocSnap = await getDoc(userDocRef);
            let userData;
            const today = new Date().toDateString();

            if (userDocSnap.exists()) {
                userData = userDocSnap.data();
                xp = userData.xp || 0;
                level = userData.level || 1;
                progressCount = userData.challengeProgress || 0;

                // --- LOGIQUE STREAK (Synchronisation Firestore) ---
                let streak = userData.streak || 0;
                let lastLogin = userData.lastLoginDate || null;

                if (lastLogin !== today) {
                    const yesterday = new Date();
                    yesterday.setDate(yesterday.getDate() - 1);
                    
                    if (lastLogin === yesterday.toDateString()) {
                        streak++;
                    } else {
                        streak = 1;
                    }
                    // Mise à jour immédiate sur le serveur
                    await updateDoc(userDocRef, { streak: streak, lastLoginDate: today });
                }
                updateStreakDisplay(streak);
            } else {
                // Initialisation nouvel utilisateur
                const initialData = {
                    email: user.email,
                    xp: 0,
                    level: 1,
                    challengeProgress: 0,
                    streak: 1,
                    lastLoginDate: today
                };
                await setDoc(userDocRef, initialData);
                xp = 0; level = 1; progressCount = 0;
                updateStreakDisplay(1);
            }
            updateXPDisplay();
        } catch (error) {
            console.error("Erreur Firestore :", error);
        }

    } else {
        currentUserId = null;
        if (authBtn) {
            authBtn.innerText = "Connexion";
            authBtn.href = "auth.html";
        }
        if (document.body.hasAttribute("data-protected")) {
            window.location.href = "auth.html";
        }
        updateStreakDisplay(0);
    }
});

// ==================== AFFICHAGE ====================
function updateXPDisplay() {
    const xpDisplay = document.getElementById("xpDisplay");
    const levelDisplay = document.getElementById("levelDisplay");
    const progress = document.getElementById("progress");
    const progressFill = document.getElementById("progressFill");

    if (xpDisplay) xpDisplay.innerText = xp + " XP";
    if (levelDisplay) levelDisplay.innerText = "Niveau " + level;
    if (progress) progress.innerText = progressCount + "/7 jours";
    
    if (progressFill) {
        const percentage = Math.min((progressCount / 7) * 100, 100);
        progressFill.style.width = percentage + "%";
    }
}

function updateStreakDisplay(streak) {
    const streakDisplays = document.querySelectorAll("#streakDisplay, [data-streak]");
    streakDisplays.forEach(el => {
        el.innerText = streak + " jour" + (streak > 1 ? "s" : "");
    });
}
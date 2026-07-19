import { auth } from "./firebase-config.js";
import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";

const authForm = document.getElementById("authForm");
const authEmail = document.getElementById("authEmail");
const authPassword = document.getElementById("authPassword");
const authMessage = document.getElementById("authMessage");
const btnRegister = document.getElementById("btnRegister");

// 1. CONNEXION (SIGN IN)
if (authForm) {
  authForm.addEventListener("submit", (e) => {
    e.preventDefault();
    
    const email = authEmail.value.trim();
    const password = authPassword.value;

    signInWithEmailAndPassword(auth, email, password)
      .then((userCredential) => {
        authMessage.style.color = "#4caf50";
        authMessage.innerText = "Connexion réussie! Redirection...";
        setTimeout(() => {
          window.location.href = "dashboard.html";
        }, 1500);
      })
      .catch((error) => {
        authMessage.style.color = "#f44336";
        authMessage.innerText = "Erreur de connexion : " + error.message;
        console.error(error);
      });
  });
}

// 2. INSCRIPTION (SIGN UP)
if (btnRegister) {
  btnRegister.addEventListener("click", (e) => {
    // Empêche la soumission accidentelle du formulaire principal
    e.preventDefault(); 

    const email = authEmail.value.trim();
    const password = authPassword.value;

    if (!email || !password) {
      authMessage.style.color = "#f44336";
      authMessage.innerText = "Veuillez remplir tous les champs.";
      return;
    }

    if (password.length < 6) {
      authMessage.style.color = "#f44336";
      authMessage.innerText = "Le mot de passe doit contenir au moins 6 caractères.";
      return;
    }

    createUserWithEmailAndPassword(auth, email, password)
      .then((userCredential) => {
        authMessage.style.color = "#4caf50";
        authMessage.innerText = "Compte créé avec succès! Connexion automatique...";
        setTimeout(() => {
          window.location.href = "dashboard.html";
        }, 1500);
      })
      .catch((error) => {
        authMessage.style.color = "#f44336";
        authMessage.innerText = "Erreur d'inscription : " + error.message;
        console.error(error);
      });
  });
}
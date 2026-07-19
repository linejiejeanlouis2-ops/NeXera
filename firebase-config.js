// 1. Importation des modules Firebase depuis le CDN web officiel
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

// 2. Votre configuration Firebase Web App mise à jour
const firebaseConfig = {
  apiKey: "AIzaSyAljiXzJCnOcLq28FKljY01088rfkrUCC8",
  authDomain: "nexera-cloud.firebaseapp.com",
  projectId: "nexera-cloud",
  storageBucket: "nexera-cloud.firebasestorage.app",
  messagingSenderId: "339645742035",
  appId: "1:339645742035:web:23269ca84eadf4e283cd26"
};

// 3. Initialisation de l'application Firebase
const app = initializeApp(firebaseConfig);

// 4. Exportation des services pour auth.js et script.js
export const auth = getAuth(app);
export const db = getFirestore(app);
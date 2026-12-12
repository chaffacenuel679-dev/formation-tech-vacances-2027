// Configuration Firebase du projet « formation-tech-vacances-2027 ».
// Ces valeurs sont publiques par conception : la sécurité est assurée par les règles Firestore (firestore.rules).
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { getFunctions } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-functions.js";

const firebaseConfig = {
  apiKey: "AIzaSyCmSBmKVEvwJHoEEwfqWSiAvFpcq-8boV8",
  authDomain: "formation-tech-vacances-2027.firebaseapp.com",
  projectId: "formation-tech-vacances-2027",
  storageBucket: "formation-tech-vacances-2027.firebasestorage.app",
  messagingSenderId: "315982862455",
  appId: "1:315982862455:web:f80ce24439b264b2dcce72"
};

export const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const functions = getFunctions(app);

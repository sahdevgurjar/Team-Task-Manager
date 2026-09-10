import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyCN_0RIwd3dydiZD2kmhEIN2K-OTUsiN1I",
  authDomain: "team-task-manager-37c9e.firebaseapp.com",
  projectId: "team-task-manager-37c9e",
  storageBucket: "team-task-manager-37c9e.firebasestorage.app",
  messagingSenderId: "540100444536",
  appId: "1:540100444536:web:3b6a0bd0e3222ebf57088d",
  measurementId: "G-210CFVZ1J4"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
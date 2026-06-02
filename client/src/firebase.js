import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: "AIzaSyC_DYWhr8uR2jxKfyWDmmkJfa0Uy9rYyMI",
  authDomain: "credhire-af9d2.firebaseapp.com",
  projectId: "credhire-af9d2",
  storageBucket: "credhire-af9d2.firebasestorage.app",
  messagingSenderId: "682466459641",
  appId: "1:682466459641:web:a0fa0f80fa99cb2ef80728",
};

const app = initializeApp(firebaseConfig);

export const db = getFirestore(app);
export const storage = getStorage(app);

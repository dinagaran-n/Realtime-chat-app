import { initializeApp } from 'firebase/app';
import { getDatabase } from 'firebase/database';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';

// IMPORTANT: Replace all placeholder values below with your actual Firebase project config.
// Get these from Firebase Console → Project Settings → General → Your apps → Web app config.
const firebaseConfig = {
  apiKey: "AIzaSyB8Ub_0fjDrfjR_Np8rn95AQGLmrHeoKWM",
  authDomain: "live-permission-change-tracker.firebaseapp.com",
  databaseURL: "https://live-permission-change-tracker-default-rtdb.firebaseio.com/",   // e.g. https://your-project-id-default-rtdb.firebaseio.com
  projectId: "live-permission-change-tracker",
  storageBucket: "live-permission-change-tracker.firebasestorage.app",
  messagingSenderId: "851189579931",
  appId: "1:851189579931:web:4d46c6cbd758812101463e",
};

const app = initializeApp(firebaseConfig);
export const db = getDatabase(app);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

// firebase.js — KinsFolk 2025 Web App Firebase Setup
import { initializeApp } from 'firebase/app';
import { getAnalytics } from 'firebase/analytics';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

// Optional: Uncomment when you enable Gemini AI
// import { getVertexAI, getGenerativeModel } from 'firebase/ai';

// Your Firebase configuration (from gen-lang-client-0307634640)
const firebaseConfig = {
  apiKey: "AIzaSyCkDXyAcjdngKtwiXn76kLpZJziW5_ALDs",
  authDomain: "gen-lang-client-0307634640.firebaseapp.com",
  projectId: "gen-lang-client-0307634640",
  storageBucket: "gen-lang-client-0307634640.firebasestorage.app",
  messagingSenderId: "945482210054",
  appId: "1:945482210054:web:c2586ffbcc0731e7779c87",
  measurementId: "G-P7Y45W7645"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize services
const analytics = getAnalytics(app);
const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);

// Optional: Gemini AI (uncomment when enabled in Firebase Console)
// const vertexAI = getVertexAI(app);
// const geminiModel = getGenerativeModel(vertexAI, { model: 'gemini-1.5-flash' });

// Export for use in other files
export {
  app,
  analytics,
  auth,
  db,
  storage,
  // geminiModel,  // Uncomment when ready
};

export default app;
// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
// import { getAnalytics } from "firebase/analytics";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  // Support the correctly named variable and the original misspelled name so
  // existing local .env files keep working during the migration.
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || import.meta.env.VITE_firbase_API_Key,
  authDomain: "cortexai-c4260.firebaseapp.com",
  projectId: "cortexai-c4260",
  storageBucket: "cortexai-c4260.firebasestorage.app",
  messagingSenderId: "584085250166",
  appId: "1:584085250166:web:3fb56b08b9c087f6f43f57",
  measurementId: "G-V5N8FZFD49"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
// const analytics = getAnalytics(app);

//add two line for firebase 
export const auth=getAuth(app)
export const googleprovider=new GoogleAuthProvider()
googleprovider.setCustomParameters({
  prompt: "select_account"
})

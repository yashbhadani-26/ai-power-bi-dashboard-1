import { initializeApp, getApp, getApps } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore, enableIndexedDbPersistence } from "firebase/firestore";

const firebaseConfig = {
  projectId: "pacific-canyon-tgtt6",
  appId: "1:469709063895:web:fd7a18882c3f299318d292",
  apiKey: "AIzaSyDhXeJk_7WriENylbzkcOKf9zNnJ-QtrQs",
  authDomain: "pacific-canyon-tgtt6.firebaseapp.com",
  firestoreDatabaseId: "ai-studio-dfd39a94-35a4-434b-a584-12ea7eb8ff35",
  storageBucket: "pacific-canyon-tgtt6.firebasestorage.app",
  messagingSenderId: "469709063895"
};

// Initialize Firebase
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
const auth = getAuth(app);
const db = getFirestore(app, "ai-studio-dfd39a94-35a4-434b-a584-12ea7eb8ff35");

// Enable offline persistence for seamless offline productivity
if (typeof window !== "undefined") {
  enableIndexedDbPersistence(db).catch((err) => {
    if (err.code === "failed-precondition") {
      // Multiple tabs open, persistence can only be enabled in one tab at a time.
      console.warn("Firestore persistence failed-precondition: Multiple tabs open.");
    } else if (err.code === "unimplemented") {
      // The current browser does not support all of the features required to enable persistence
      console.warn("Firestore persistence unimplemented in this browser.");
    }
  });
}

export { app, auth, db };

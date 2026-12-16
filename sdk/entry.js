// Entry point of the local Firebase SDK bundle (built into ../firebase-sdk.js by: npm run build:sdk).
// Only what cloud.js uses; one bundle, so app, auth and firestore share a single Firebase app instance.
import { initializeApp } from 'firebase/app';
import { GoogleAuthProvider, getAuth, getRedirectResult, onAuthStateChanged, signInWithPopup, signInWithRedirect, signOut } from 'firebase/auth';
import { collection, deleteDoc, doc, getDoc, getDocs, getFirestore, onSnapshot, query, serverTimestamp, setDoc, where, writeBatch } from 'firebase/firestore';
export const app = { initializeApp };
export const auth = { GoogleAuthProvider, getAuth, getRedirectResult, onAuthStateChanged, signInWithPopup, signInWithRedirect, signOut };
export const fs = { collection, deleteDoc, doc, getDoc, getDocs, getFirestore, onSnapshot, query, serverTimestamp, setDoc, where, writeBatch };

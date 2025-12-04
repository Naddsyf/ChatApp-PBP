import { initializeApp } from "firebase/app";
import { 
    getFirestore, 
    collection, 
    addDoc, 
    serverTimestamp, 
    query, 
    orderBy, 
    onSnapshot, 
    CollectionReference, 
    DocumentData,
    doc,
    setDoc,
    getDoc
} from "firebase/firestore";
import { getAuth, signInAnonymously, onAuthStateChanged, signInWithEmailAndPassword } from "firebase/auth";

const firebaseConfig = {
    apiKey: "AIzaSyBX9tvRff9JA_k_uaTGPhPb35NhO6ehXwE",
    authDomain: "chatapp-15420.firebaseapp.com",
    projectId: "chatapp-15420",
    storageBucket: "chatapp-15420.firebasestorage.app", 
    messagingSenderId: "1029832493192",
    appId: "1:1029832493192:android:76fc558d7b157f6a6d373d",
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

export const messagesCollection = collection(db, "messages") as CollectionReference<DocumentData>; 

export { 
    auth, 
    db,
    collection, 
    addDoc, 
    serverTimestamp, 
    signInAnonymously, 
    onAuthStateChanged, 
    query, 
    orderBy, 
    onSnapshot,
    signInWithEmailAndPassword,
    doc,
    setDoc,
    getDoc
};
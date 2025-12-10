const firebaseConfig = {
  apiKey: "AIzaSyAwZD04knFuVI_0STcJb9tn4KZegAlMkGs",
  authDomain: "vessel-inventory-24c91.firebaseapp.com",
  projectId: "vessel-inventory-24c91",
  storageBucket: "vessel-inventory-24c91.firebasestorage.app",
  messagingSenderId: "272854302076",
  appId: "1:272854302076:web:d3c3d308b1eaa00fabb8f9"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();
const auth = firebase.auth();

// Important for offline support (this makes it work at sea!)
db.enablePersistence({ synchronizeTabs: true })
  .catch(err => console.log("Offline persistence failed (normal on some browsers):", err));
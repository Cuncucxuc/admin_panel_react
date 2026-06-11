import { initializeApp } from "firebase/app";
import { getFirestore, collection, getDocs, limit } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyCv_NZQbsyEs_vuXuNQh-udHotxbYBc-58",
  authDomain: "appdulichthainguyen.firebaseapp.com",
  projectId: "appdulichthainguyen",
  storageBucket: "appdulichthainguyen.firebasestorage.app",
  messagingSenderId: "511296783094",
  appId: "1:511296783094:web:ebfe4b0494f51e4fa162d7"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

async function checkConnection() {
  try {
    console.log("Checking Firebase connection...");
    // Let's try to query the "destinations" collection, or any collection just to check the connection.
    const destinationsRef = collection(db, "destinations");
    const snapshot = await getDocs(destinationsRef);
    console.log("Connection successful!");
    console.log(`Found ${snapshot.size} documents in the 'destinations' collection.`);
    process.exit(0);
  } catch (error) {
    console.error("Firebase connection failed:");
    console.error(error.message);
    process.exit(1);
  }
}

checkConnection();

import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyCv_NZQbsyEs_vuXuNQh-udHotxbYBc-58",
  authDomain: "appdulichthainguyen.firebaseapp.com",
  projectId: "appdulichthainguyen",
  storageBucket: "appdulichthainguyen.firebasestorage.app",
  messagingSenderId: "511296783094",
  appId: "1:511296783094:web:ebfe4b0494f51e4fa162d7"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);
export default app;

import AsyncStorage from "@react-native-async-storage/async-storage";
import { getApp, getApps, initializeApp } from "firebase/app";
import {
  getAuth,
  initializeAuth,
} from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { Platform } from "react-native";

// Firebase client configuration is public by design. Never place service-account credentials here.
export const firebaseConfig = {
  apiKey: "AIzaSyCguiQhyB76x023hWy9y_ieEKo3j9ac47w",
  authDomain: "faliz-quotes.firebaseapp.com",
  projectId: "faliz-quotes",
  storageBucket: "faliz-quotes.firebasestorage.app",
  messagingSenderId: "621386634084",
  appId: "1:621386634084:web:432c990f86d4bf9e862071",
  measurementId: "G-7F9L4PRN03",
};

export const GOOGLE_WEB_CLIENT_ID =
  "621386634084-mg8j3ncs9dk638obv5kbb5j8nhbb2o54.apps.googleusercontent.com";

export const firebaseApp = getApps().length ? getApp() : initializeApp(firebaseConfig);

function createAuth() {
  if (Platform.OS === "web") return getAuth(firebaseApp);

  try {
    const nativeAuth = require("firebase/auth") as {
      getReactNativePersistence: (
        storage: typeof AsyncStorage,
      ) => NonNullable<Parameters<typeof initializeAuth>[1]>["persistence"];
    };
    return initializeAuth(firebaseApp, {
      persistence: nativeAuth.getReactNativePersistence(AsyncStorage),
    });
  } catch (error) {
    if ((error as { code?: string }).code === "auth/already-initialized") {
      return getAuth(firebaseApp);
    }
    throw error;
  }
}

export const auth = createAuth();
export const db = getFirestore(firebaseApp);

import {
  GoogleAuthProvider,
  signInWithCredential,
} from "firebase/auth";
import {
  GoogleOneTapSignIn,
  isNoSavedCredentialFoundResponse,
  isSuccessResponse,
} from "react-native-nitro-google-signin";
import { auth, GOOGLE_WEB_CLIENT_ID } from "@/lib/firebase";

GoogleOneTapSignIn.configure({ webClientId: GOOGLE_WEB_CLIENT_ID });

export async function signInWithGoogle() {
  await GoogleOneTapSignIn.checkPlayServices();
  let result = await GoogleOneTapSignIn.signIn();
  if (isNoSavedCredentialFoundResponse(result)) {
    result = await GoogleOneTapSignIn.createAccount();
  }
  if (!isSuccessResponse(result) || !result.data.idToken) {
    throw new Error("Google sign-in did not return a valid ID token.");
  }
  const credential = GoogleAuthProvider.credential(result.data.idToken);
  return signInWithCredential(auth, credential);
}

export async function signOutGoogleProvider(): Promise<void> {
  await GoogleOneTapSignIn.signOut();
}

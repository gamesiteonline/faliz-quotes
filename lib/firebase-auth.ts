import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  type User,
} from "firebase/auth";
import {
  doc,
  getDoc,
  runTransaction,
  serverTimestamp,
} from "firebase/firestore";
import { auth, db } from "@/lib/firebase";

export const APPROVER_EMAIL = "12345678demox@gmail.com";
const USERNAME_PATTERN = /^[a-z0-9_]{3,20}$/;

export type UserProfile = {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string;
  username: string;
  usernameLower: string;
};

export function normalizeUsername(value: string): string {
  return value.trim().replace(/^@/, "").toLocaleLowerCase("en-US");
}

export function validateUsername(value: string): string | null {
  const normalized = normalizeUsername(value);
  if (!USERNAME_PATTERN.test(normalized)) {
    return "Use 3–20 letters, numbers, or underscores for your username.";
  }
  return null;
}

export function isModerator(user: User | null | undefined): boolean {
  return Boolean(
    user?.email === APPROVER_EMAIL && user.emailVerified,
  );
}

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  const snapshot = await getDoc(doc(db, "users", uid));
  return snapshot.exists() ? (snapshot.data() as UserProfile) : null;
}

export async function saveUserProfile(
  user: User,
  usernameInput: string,
  displayNameInput: string,
): Promise<UserProfile> {
  const username = normalizeUsername(usernameInput);
  const validationError = validateUsername(username);
  if (validationError) throw new Error(validationError);

  const displayName = displayNameInput.trim() || username;
  if (user.displayName !== displayName) {
    await updateProfile(user, { displayName });
  }

  const profileRef = doc(db, "users", user.uid);
  const newClaimRef = doc(db, "usernames", username);

  await runTransaction(db, async (transaction) => {
    const currentProfile = await transaction.get(profileRef);
    const newClaim = await transaction.get(newClaimRef);
    const previousUsername = currentProfile.exists()
      ? String(currentProfile.data().usernameLower ?? "")
      : "";
    const previousClaimRef = previousUsername && previousUsername !== username
      ? doc(db, "usernames", previousUsername)
      : null;
    const previousClaim = previousClaimRef
      ? await transaction.get(previousClaimRef)
      : null;

    if (newClaim.exists() && newClaim.data().uid !== user.uid) {
      throw new Error("That username is already taken. Try another one.");
    }
    if (previousClaim?.exists() && previousClaim.data().uid !== user.uid) {
      throw new Error("Your previous username claim could not be verified.");
    }

    const profile: UserProfile & { createdAt: unknown; updatedAt: unknown } = {
      uid: user.uid,
      email: user.email ?? "",
      displayName,
      photoURL: user.photoURL ?? "",
      username,
      usernameLower: username,
      createdAt: currentProfile.exists()
        ? currentProfile.data().createdAt ?? serverTimestamp()
        : serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    transaction.set(newClaimRef, { uid: user.uid, username });
    transaction.set(profileRef, profile);
    if (previousClaimRef && previousClaim?.exists()) {
      transaction.delete(previousClaimRef);
    }
  });

  const saved = await getUserProfile(user.uid);
  if (!saved) throw new Error("Your profile could not be loaded after saving.");
  return saved;
}

export async function registerWithEmail(
  email: string,
  password: string,
  username: string,
): Promise<User> {
  const normalizedEmail = email.trim().toLocaleLowerCase("en-US");
  if (!normalizedEmail) throw new Error("Enter your email address.");
  if (password.length < 8) throw new Error("Use a password with at least 8 characters.");
  const usernameError = validateUsername(username);
  if (usernameError) throw new Error(usernameError);

  const credential = await createUserWithEmailAndPassword(auth, normalizedEmail, password);
  await saveUserProfile(credential.user, username, username);
  await sendEmailVerification(credential.user);
  return credential.user;
}

export async function signInWithEmail(email: string, password: string): Promise<User> {
  const normalizedEmail = email.trim().toLocaleLowerCase("en-US");
  if (!normalizedEmail || !password) throw new Error("Enter your email and password.");
  const credential = await signInWithEmailAndPassword(auth, normalizedEmail, password);
  return credential.user;
}

export async function sendVerificationEmail(user: User): Promise<void> {
  if (!user.email) throw new Error("This account does not have an email address.");
  if (user.emailVerified) throw new Error("This email address is already verified.");
  await sendEmailVerification(user);
}

export async function sendPasswordReset(email: string): Promise<void> {
  const normalizedEmail = email.trim().toLocaleLowerCase("en-US");
  if (!normalizedEmail) throw new Error("Enter your email address first.");
  await sendPasswordResetEmail(auth, normalizedEmail);
}

export async function signOutFirebase(): Promise<void> {
  await signOut(auth);
}

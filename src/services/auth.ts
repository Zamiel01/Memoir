import {
  createUserWithEmailAndPassword,
  getAdditionalUserInfo,
  onAuthStateChanged,
  signInAnonymously,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  updateProfile,
  type User,
} from "firebase/auth";
import {
  doc,
  getDoc,
  setDoc,
  type DocumentData,
} from "firebase/firestore";
import { auth, db, googleProvider } from "../lib/firebase";

export interface AuthUser {
  uid: string;
  name: string;
  email: string;
  anonymous: boolean;
  role: "admin" | "user";
}

function nameFromEmail(email: string): string {
  const base = email.split("@")[0].replace(/[._-]+/g, " ").trim() || "Organizer";
  return base.charAt(0).toUpperCase() + base.slice(1);
}

function toAuthUser(user: User): AuthUser {
  return {
    uid: user.uid,
    name: user.displayName || (user.email ? nameFromEmail(user.email) : "Organizer"),
    email: user.email ?? "",
    anonymous: user.isAnonymous,
    role: "user",
  };
}

/** Creates or updates a user profile doc in Firestore (non-anonymous users only).
 *  Returns the user's role ("admin" | "user"), defaulting to "user".
 */
export async function ensureUserDoc(user: AuthUser): Promise<"admin" | "user"> {
  if (user.anonymous) return "user";
  const userRef = doc(db, "users", user.uid);
  const snap = await getDoc(userRef);
  const existing = snap.exists() ? (snap.data() as { role?: "admin" | "user" }) : undefined;
  const role = existing?.role ?? "user";

  const data: DocumentData = {
    email: user.email ?? "",
    name: user.name,
    lastSignIn: Date.now(),
  };
  if (!snap.exists()) {
    Object.assign(data, {
      uid: user.uid,
      role,
      isBanned: false,
      createdAt: Date.now(),
    });
  }
  await setDoc(userRef, data, { merge: true });
  return role;
}

/** Subscribes to Firebase Auth state; returns an unsubscribe function. */
export function subscribeAuth(onChange: (user: AuthUser | null) => void): () => void {
  return onAuthStateChanged(auth, (user) => onChange(user ? toAuthUser(user) : null));
}

export async function signInWithEmail(email: string, password: string): Promise<void> {
  await signInWithEmailAndPassword(auth, email.trim(), password);
}

export async function registerWithEmail(
  email: string,
  password: string
): Promise<AuthUser> {
  const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
  await updateProfile(cred.user, { displayName: nameFromEmail(email) });
  return toAuthUser(cred.user);
}

export async function signInWithGoogle(): Promise<void> {
  try {
    const cred = await signInWithPopup(auth, googleProvider);
    const isNew = getAdditionalUserInfo(cred)?.isNewUser;
    if (isNew && !cred.user.displayName) {
      await updateProfile(cred.user, { displayName: nameFromEmail(cred.user.email ?? "") });
    }
  } catch (error) {
    const code = (error as { code?: string }).code;
    if (code === "auth/popup-blocked" || code === "auth/operation-not-supported-in-this-environment") {
      await signInWithRedirect(auth, googleProvider);
      return;
    }
    throw error;
  }
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

/** Guests get a silent anonymous account so Firestore rules can scope their access. */
export async function ensureAnonymousGuest(): Promise<AuthUser> {
  if (auth.currentUser) return toAuthUser(auth.currentUser);
  const cred = await signInAnonymously(auth);
  return toAuthUser(cred.user);
}

export function friendlyAuthError(error: unknown): string {
  const code = (error as { code?: string })?.code ?? "";
  switch (code) {
    case "auth/invalid-email":
      return "Enter a valid email address.";
    case "auth/user-not-found":
    case "auth/wrong-password":
    case "auth/invalid-credential":
      return "Email or password is incorrect.";
    case "auth/email-already-in-use":
      return "An account with that email already exists.";
    case "auth/weak-password":
      return "Choose a password with at least 6 characters.";
    case "auth/popup-closed-by-user":
    case "auth/cancelled-popup-request":
      return "Google sign-in was cancelled.";
    case "auth/too-many-requests":
      return "Too many attempts. Try again in a moment.";
    case "auth/network-request-failed":
      return "Network error. Check your connection.";
    case "auth/operation-not-allowed":
      return "This sign-in method isn't enabled yet.";
    default:
      return (error as Error)?.message || "Something went wrong. Please try again.";
  }
}

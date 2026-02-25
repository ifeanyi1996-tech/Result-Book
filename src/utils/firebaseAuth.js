// ─── Firebase Auth Service ────────────────────────────────────────────────────
//
// ADMIN LOGIN
//   The admin types the Gmail address + password they registered in the
//   Firebase Console (Authentication → Users → Add user).
//   Any Firebase account whose email does NOT match the teacher pattern
//   is treated as an admin.
//
// TEACHER LOGIN
//   Teachers type a numeric PIN that the admin set for them.
//   Behind the scenes the app maps each teacher to a Firebase account using:
//     email    →  t.<teacherId>@education-3ee7d.firebaseapp.com
//     password →  their PIN
//   The Firebase account is created silently on first login.
//   Using the project's own authDomain as the email domain guarantees it
//   is always a valid, accepted format.

import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
} from "firebase/auth";
import { auth } from "../firebase";

// Teacher emails follow this pattern so we can tell them apart from admins
const TEACHER_PREFIX = "t.";
const TEACHER_SUFFIX = "@education-3ee7d.firebaseapp.com";

function makeTeacherEmail(teacherId) {
  return `${TEACHER_PREFIX}${teacherId}${TEACHER_SUFFIX}`;
}

export function isTeacherEmail(email) {
  return (
    typeof email === "string" &&
    email.startsWith(TEACHER_PREFIX) &&
    email.endsWith(TEACHER_SUFFIX)
  );
}

export function teacherIdFromEmail(email) {
  return email
    .replace(TEACHER_PREFIX, "")
    .replace(TEACHER_SUFFIX, "");
}

// ── Admin: sign in with real Firebase Gmail + password ───────────────────────
export async function firebaseAdminLogin(email, password) {
  try {
    await signInWithEmailAndPassword(auth, email.trim(), password);
    return { ok: true };
  } catch (err) {
    switch (err.code) {
      case "auth/user-not-found":
      case "auth/wrong-password":
      case "auth/invalid-credential":
      case "auth/invalid-email":
        return {
          ok: false,
          message: "Invalid email or password. Check your Firebase account.",
        };
      case "auth/too-many-requests":
        return {
          ok: false,
          message: "Too many failed attempts. Please wait and try again.",
        };
      case "auth/network-request-failed":
        return {
          ok: false,
          message: "Network error. Please check your connection.",
        };
      default:
        return { ok: false, message: "Sign-in failed: " + err.message };
    }
  }
}

// ── Teacher: sign in with PIN (auto-provisions Firebase account) ─────────────
export async function firebaseTeacherLogin(teacher) {
  const email    = makeTeacherEmail(teacher.id);
  const password = teacher.pin;

  // Try signing in first (the common case after first login)
  try {
    await signInWithEmailAndPassword(auth, email, password);
    return { ok: true };
  } catch (err) {
    // Account doesn't exist yet → create it silently on first login
    if (
      err.code === "auth/user-not-found" ||
      err.code === "auth/invalid-credential"
    ) {
      try {
        await createUserWithEmailAndPassword(auth, email, password);
        return { ok: true };
      } catch (createErr) {
        return {
          ok: false,
          message: "Could not create teacher account: " + createErr.message,
        };
      }
    }
    if (err.code === "auth/network-request-failed") {
      return { ok: false, message: "Network error. Please check your connection." };
    }
    return { ok: false, message: "Sign-in failed: " + err.message };
  }
}

// ── Sign out (works for both admin and teacher) ──────────────────────────────
export async function firebaseLogout() {
  try {
    await signOut(auth);
  } catch (_) {
    // Ignore sign-out errors — session is cleared regardless
  }
}

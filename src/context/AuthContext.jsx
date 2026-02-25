// ─── AuthContext ──────────────────────────────────────────────────────────────
// Manages Firebase Authentication state for the whole app.
//
// session shape:
//   null                               → not logged in
//   { role: "admin",   email }         → logged in as admin
//   { role: "teacher", teacher: {...} } → logged in as teacher
//
// authLoading: true while Firebase is resolving the persisted session on
//   page load / refresh (prevents a flash of the login screen).

import React, { createContext, useContext, useState, useEffect } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "../firebase";
import {
  firebaseAdminLogin,
  firebaseTeacherLogin,
  firebaseLogout,
  isTeacherEmail,
  teacherIdFromEmail,
} from "../utils/firebaseAuth";
import { loadDB } from "../utils/db";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session,     setSession]     = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [portal,      setPortal]      = useState("admin"); // which login tab is shown

  // ── Listen to Firebase auth state (handles page refreshes) ──────────────
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      if (!firebaseUser) {
        setSession(null);
        setAuthLoading(false);
        return;
      }

      const db = loadDB();

      if (isTeacherEmail(firebaseUser.email)) {
        // Re-hydrate teacher session from local DB
        const teacherId = teacherIdFromEmail(firebaseUser.email);
        const teacher   = db.teachers.find((t) => t.id === teacherId);

        if (teacher) {
          setSession({ role: "teacher", teacher });
        } else {
          // Teacher was deleted from DB while still signed in — force sign out
          firebaseLogout();
          setSession(null);
        }
      } else {
        // Any other Firebase account is an admin
        setSession({ role: "admin", email: firebaseUser.email });
      }

      setAuthLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // ── Admin login: Firebase email + password ───────────────────────────────
  async function adminLogin(email, password) {
    if (!email || !email.includes("@")) {
      return { ok: false, message: "Please enter a valid email address." };
    }
    if (!password) {
      return { ok: false, message: "Please enter your password." };
    }

    const result = await firebaseAdminLogin(email.trim(), password);
    if (result.ok) {
      setSession({ role: "admin", email: email.trim() });
    }
    return result;
  }

  // ── Teacher login: numeric PIN ────────────────────────────────────────────
  async function teacherLogin(pin) {
    const db      = loadDB();
    const teacher = db.teachers.find((t) => t.pin === pin);

    if (!teacher) {
      return { ok: false, message: "Invalid PIN. Contact your admin." };
    }
    const subject = db.subjects.find((s) => s.id === teacher.subject);
    if (!subject) {
      return { ok: false, message: "No subject assigned to you. Contact admin." };
    }

    const result = await firebaseTeacherLogin(teacher);
    if (result.ok) {
      setSession({ role: "teacher", teacher });
    }
    return result;
  }

  // ── Logout ────────────────────────────────────────────────────────────────
  async function logout() {
    await firebaseLogout();
    setSession(null);
  }

  // ── Switch between admin / teacher login tabs ────────────────────────────
  function switchPortal() {
    setPortal((p) => (p === "admin" ? "teacher" : "admin"));
  }

  return (
    <AuthContext.Provider
      value={{ session, authLoading, portal, adminLogin, teacherLogin, logout, switchPortal }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}

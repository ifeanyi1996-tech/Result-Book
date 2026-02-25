// ─── App (root component) ─────────────────────────────────────────────────────
// Reads Firebase auth state and renders:
//   • Splash screen while Firebase resolves the persisted session
//   • LoginPage when no session exists
//   • Topbar + AdminPage or TeacherPage when logged in

import React from "react";
import { useAuth }   from "./context/AuthContext";
import { useDB }     from "./context/DBContext";
import LoginPage     from "./components/common/LoginPage";
import Topbar        from "./components/common/Topbar";
import Toast         from "./components/common/Toast";
import AdminPage     from "./pages/Admin/AdminPage";
import TeacherPage   from "./pages/Teacher/TeacherPage";
import { useToast }  from "./utils/useToast";
import styles        from "./App.module.css";

export default function App() {
  const { session, authLoading, portal, adminLogin, teacherLogin, logout, switchPortal } = useAuth();
  const { db }            = useDB();
  const { toasts, toast } = useToast();

  const teacherSubjectName =
    session?.role === "teacher"
      ? db.subjects.find((s) => s.id === session.teacher?.subject)?.name
      : undefined;

  // Delegate login to the correct handler depending on which portal is active.
  // Admin   → onLogin(email, password)
  // Teacher → onLogin(pin)
  async function handleLogin(...args) {
    return portal === "admin"
      ? adminLogin(args[0], args[1])
      : teacherLogin(args[0]);
  }

  // ── Splash: Firebase is re-hydrating the session from its persistence layer ─
  if (authLoading) {
    return (
      <div className={styles.splash}>
        <div className={styles.splashLogo}>
          Edu<span className={styles.splashGold}>Result</span>
        </div>
        <div className={styles.splashSpinner} />
        <p className={styles.splashNote}>Loading…</p>
      </div>
    );
  }

  return (
    <>
      <Toast toasts={toasts} />

      {!session ? (
        <LoginPage
          portal={portal}
          onLogin={handleLogin}
          onSwitchPortal={switchPortal}
        />
      ) : (
        <>
          <Topbar
            role={session.role}
            teacherName={session.teacher?.name}
            subjectName={teacherSubjectName}
            locked={db.locked}
            onLogout={logout}
          />
          {session.role === "admin"
            ? <AdminPage   toast={toast} />
            : <TeacherPage teacher={session.teacher} toast={toast} />
          }
        </>
      )}
    </>
  );
}

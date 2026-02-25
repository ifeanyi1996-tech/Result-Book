// ─── LoginPage ────────────────────────────────────────────────────────────────
// Two-portal login screen:
//
//   Admin portal   → Email address + Password  (real Firebase account)
//   Teacher portal → Numeric PIN               (managed by admin in-app)
//
// Both portals are on the same page; a tab row lets users switch between them.

import React, { useState } from "react";
import styles from "./LoginPage.module.css";

export default function LoginPage({ portal, onLogin, onSwitchPortal }) {
  const isAdmin = portal === "admin";

  // Admin fields
  const [email,    setEmail]    = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);

  // Teacher field
  const [pin, setPin] = useState("");

  const [errorMsg, setErrorMsg] = useState("");
  const [loading,  setLoading]  = useState(false);

  function clearError() {
    if (errorMsg) setErrorMsg("");
  }

  async function handleSubmit() {
    setErrorMsg("");
    setLoading(true);
    try {
      const result = isAdmin
        ? await onLogin(email.trim(), password)
        : await onLogin(pin.trim());

      if (!result.ok) {
        setErrorMsg(result.message);
        if (!isAdmin) setPin(""); // clear PIN on failure
      }
    } catch (e) {
      setErrorMsg("Unexpected error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function onKey(e) {
    if (e.key === "Enter") handleSubmit();
  }

  return (
    <div className={[styles.screen, isAdmin ? styles.adminBg : styles.teacherBg].join(" ")}>

      {/* Background blobs */}
      <div className={styles.blobTop} />
      <div className={styles.blobBottom} />

      <div className={`${styles.card} anim-fade-up`}>

        {/* ── Header ── */}
        <div className={styles.logoRow}>
          <div className={styles.logoCircle}>FP</div>
          <div>
            <div className={styles.logoText}>Edu<span className={styles.logoAccent}>Result</span></div>
            <div className={styles.schoolName}>Future Pride Model Secondary School</div>
          </div>
        </div>

        {/* ── Portal tabs ── */}
        <div className={styles.tabs}>
          <button
            className={[styles.tab, !isAdmin ? "" : styles.tabActive].join(" ")}
            onClick={isAdmin ? undefined : onSwitchPortal}
            disabled={loading}
          >
            🔐 Admin
          </button>
          <button
            className={[styles.tab, isAdmin ? "" : styles.tabActive].join(" ")}
            onClick={!isAdmin ? undefined : onSwitchPortal}
            disabled={loading}
          >
            📝 Teacher
          </button>
        </div>

        {/* ── Firebase badge ── */}
        <div className={styles.firebaseBadge}>
          <span className={[styles.dot, isAdmin ? styles.dotAdmin : styles.dotTeacher].join(" ")} />
          Secured by Firebase Authentication
        </div>

        {/* ── ADMIN: email + password ── */}
        {isAdmin ? (
          <div className={styles.form}>
            <div className={styles.field}>
              <label className={styles.label}>Email Address</label>
              <input
                type="email"
                value={email}
                onChange={(e) => { setEmail(e.target.value); clearError(); }}
                onKeyDown={onKey}
                placeholder="you@gmail.com"
                disabled={loading}
                autoComplete="email"
                className={[styles.input, errorMsg ? styles.inputErr : ""].join(" ")}
              />
            </div>

            <div className={styles.field}>
              <label className={styles.label}>Password</label>
              <div className={styles.passWrap}>
                <input
                  type={showPass ? "text" : "password"}
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); clearError(); }}
                  onKeyDown={onKey}
                  placeholder="Your password"
                  disabled={loading}
                  autoComplete="current-password"
                  className={[styles.input, styles.inputGrow, errorMsg ? styles.inputErr : ""].join(" ")}
                />
                <button
                  type="button"
                  className={styles.eyeBtn}
                  onClick={() => setShowPass((v) => !v)}
                  tabIndex={-1}
                  aria-label={showPass ? "Hide password" : "Show password"}
                >
                  {showPass ? "🙈" : "👁️"}
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* ── TEACHER: PIN ── */
          <div className={styles.form}>
            <div className={styles.field}>
              <label className={styles.label}>Your PIN</label>
              <input
                type="password"
                inputMode="numeric"
                value={pin}
                onChange={(e) => { setPin(e.target.value); clearError(); }}
                onKeyDown={onKey}
                placeholder="· · · ·"
                maxLength={6}
                disabled={loading}
                className={[styles.input, styles.inputPin, errorMsg ? styles.inputErr : ""].join(" ")}
              />
              <p className={styles.pinNote}>Use the PIN your admin gave you.</p>
            </div>
          </div>
        )}

        {/* ── Error ── */}
        {errorMsg && (
          <div className={styles.errorBox}>
            <span className={styles.errorIcon}>⚠️</span>
            {errorMsg}
          </div>
        )}

        {/* ── Submit ── */}
        <button
          onClick={handleSubmit}
          disabled={loading}
          className={[styles.submitBtn, isAdmin ? styles.submitAdmin : styles.submitTeacher].join(" ")}
        >
          {loading
            ? <span className={styles.spinner} />
            : isAdmin ? "Sign In to Admin Portal" : "Enter Teacher Portal"
          }
        </button>

      </div>
    </div>
  );
}

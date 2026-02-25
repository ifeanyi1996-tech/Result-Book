import React, { createContext, useContext, useState, useCallback, useEffect } from "react";
import { loadDB, saveDB } from "../utils/db";

// ─── DB Context ─────────────────────────────────────────────────────────────
// Provides the database state and an `updateDB` helper to every component.
// updateDB accepts a function that receives the current db and returns the next db.

const DBContext = createContext(null);

export function DBProvider({ children }) {
  const [db, setDb] = useState(() => loadDB());

  // Re-sync when the tab regains focus (handles admin → teacher tab switching)
  useEffect(() => {
    const handleFocus = () => setDb(loadDB());
    window.addEventListener("focus", handleFocus);
    return () => window.removeEventListener("focus", handleFocus);
  }, []);

  const updateDB = useCallback((fn) => {
    setDb((current) => {
      const next = fn({ ...current });
      saveDB(next);
      return next;
    });
  }, []);

  return (
    <DBContext.Provider value={{ db, setDb, updateDB }}>
      {children}
    </DBContext.Provider>
  );
}

export function useDB() {
  const ctx = useContext(DBContext);
  if (!ctx) throw new Error("useDB must be used inside DBProvider");
  return ctx;
}

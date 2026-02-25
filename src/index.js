import React from "react";
import ReactDOM from "react-dom/client";
import "./styles/global.css";
import App from "./App";
import { DBProvider } from "./context/DBContext";
import { AuthProvider } from "./context/AuthContext";

// ─── Entry Point ─────────────────────────────────────────────────────────────
// Wrap the app in providers so all components have access to auth and database.

const root = ReactDOM.createRoot(document.getElementById("root"));

root.render(
  <React.StrictMode>
    <DBProvider>
      <AuthProvider>
        <App />
      </AuthProvider>
    </DBProvider>
  </React.StrictMode>
);

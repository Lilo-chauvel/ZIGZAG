import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./styles/global.css";
import { App } from "./ui/App";
import { LANG } from "./ui/texts";

// Pour les lecteurs d'écran et la traduction automatique du navigateur.
document.documentElement.lang = LANG;

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

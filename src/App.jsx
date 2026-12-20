import { useState, useEffect, useRef } from "react";

/* ============================================================
   PARTAGE AMIABLE — FIDAL Notaires
   (la cave de l'étude)
   15/12/2026 (JFD : « elle a vieilli dans son look », « on fait tout ») — refonte aux couleurs de la suite :
   nuit #0F2238 et cyan #6DD5DC de l'animation d'ouverture, titres Georgia ; connexion par CARNET (voile dans
   index.html, plus de liste déroulante des noms) ; barre unique (recherche, couleurs, bouton « Filtres ») ;
   grille de cartes sur ordinateur ; notes en deux pastilles nettes ; régions harmonisées ; cartes d'attente
   pendant l'ouverture ; le haut se replie de lui-même quand on ouvre « Nouveau rapport ».
   Backend : /api/items (Postgres), /api/identify (Anthropic). Archivage Drive côté serveur.
   ============================================================ */

const C = {
  fond: "#0F2238",
  nuit: "#0B1A2C",
  carteH: "#17304C",
  carteB: "#122740",
  bord: "#2A456655",
  filet: "#24405F",
  teal: "#6DD5DC",
  tealDim: "#4FA8AE",
  blanc: "#E8EFF5",
  gris: "#92A6B8",
  grisFonce: "#647B92",
};
const OCRE = "#F2D27E";

const SENSATIONS = {
  rouge: ["Fruits rouges", "Fruits noirs", "Épicé", "Boisé", "Tannique", "Soyeux", "Puissant", "Frais", "Cuir"],
  blanc: ["Agrumes", "Fruits blancs", "Floral", "Minéral", "Beurré", "Miel", "Vif", "Rond", "Exotique"],
  "rosé": ["Fruits rouges", "Agrumes", "Pamplemousse", "Floral", "Vif", "Léger", "Bonbon", "Épicé", "Gourmand"],
  effervescent: ["Brioché", "Toasté", "Bulles fines", "Crémeux", "Vif", "Agrumes", "Fruits blancs", "Floral", "Minéral"],
  defaut: ["Fruité", "Floral", "Épicé", "Boisé", "Minéral", "Frais", "Rond", "Puissant", "Soyeux"],
};
function sensationsPour(couleur) {
  const c = (couleur || "").toLowerCase();
  if (c.includes("rouge")) return SENSATIONS.rouge;
  if (c.includes("blanc")) return SENSATIONS.blanc;
  if (c.includes("ros")) return SENSATIONS["rosé"];
  if (c.includes("efferv") || c.includes("champ") || c.includes("crémant")) return SENSATIONS.effervescent;
  return SENSATIONS.defaut;
}

const fontCaps = {
  fontFamily: "'Open Sans', 'Segoe UI', sans-serif",
  textTransform: "uppercase",
  letterSpacing: "0.22em",
  fontWeight: 700,
};
const fontSerifIt = {
  fontFamily: "Gelasio, Georgia, serif",
  fontStyle: "italic",
  fontWeight: 400,
};
const fontBody = { fontFamily: "'Open Sans', 'Segoe UI', sans-serif" };

const fondTexture = {
  backgroundColor: C.fond,
  backgroundImage: "radial-gradient(1200px 600px at 50% -200px, #1B3A5C 0%, transparent 70%)",
  backgroundAttachment: "fixed",
};
const fontTitre = { fontFamily: "Georgia, 'Times New Roman', serif", fontWeight: 400 };

const tuile = {
  background: `linear-gradient(170deg, ${C.carteH} 0%, ${C.carteB} 100%)`,
  border: `1px solid ${C.bord}`,
  borderRadius: 16,
  boxShadow: "0 10px 28px rgba(0,0,0,0.28), inset 0 1px 0 rgba(255,255,255,0.04)",
};

const champ = {
  ...fontBody,
  width: "100%",
  boxSizing: "border-box",
  background: C.nuit,
  border: `1px solid ${C.filet}`,
  borderRadius: 12,
  color: C.blanc,
  padding: "11px 14px",
  fontSize: 14,
  outline: "none",
};

const boutonPlein = {
  ...fontCaps,
  letterSpacing: "0.18em",
  background: C.teal,
  color: C.nuit,
  border: "none",
  borderRadius: 12,
  padding: "12px 22px",
  fontSize: 13,
  cursor: "pointer",
};

const boutonLigne = {
  ...fontCaps,
  letterSpacing: "0.16em",
  background: "transparent",
  color: C.teal,
  border: `1px solid ${C.teal}66`,
  borderRadius: 12,
  padding: "10px 18px",
  fontSize: 12,
  cursor: "pointer",
};

/* ---------- barre d'outils : libellés, pastilles et chips couleur ---------- */

const labelBloc = {
  ...fontCaps,
  fontSize: 11,
  letterSpacing: "0.26em",
  color: C.gris,
  margin: "0 0 11px",
};

const rangeeChoix = { display: "flex", flexWrap: "wrap", gap: 9 };

const chipCouleur = {
  position: "relative",
  overflow: "hidden",
  border: "1px solid transparent",
  boxSizing: "border-box",
  borderRadius: 13,
  padding: "10px 16px",
  ...fontCaps,
  fontSize: 12,
  letterSpacing: "0.15em",
  cursor: "pointer",
  color: C.blanc,
  transition: "opacity .15s, transform .15s, box-shadow .15s",
};

// [valeur de filtre, libellé, fond, texte, liseré turquoise ?, bulles ?]
const COULEURS = [
  ["", "Tous", "#6DD5DC", "#0B1A2C", false, false],
  ["rouge", "Rouge", "#561A24", "#F2F6FA", false, false],
  ["blanc", "Blanc", "#8A6F2A", "#F2F6FA", false, false],
  ["ros", "Rosé", "#AE4F60", "#F2F6FA", false, false],
  ["efferv", "Bulles", "#16273E", "#F2F6FA", false, true],
];

// Bulles évidées réparties sur la pastille « Bulles » : [gauche, haut(px), diamètre(px), opacité]
const POS_BULLES = [
  ["5%", 4, 8, 0.55],
  ["23%", 15, 6, 0.4],
  ["37%", 3, 5, 0.45],
  ["50%", 17, 7, 0.4],
  ["64%", 3, 6, 0.5],
  ["79%", 13, 8, 0.55],
  ["91%", 5, 5, 0.4],
  ["14%", 27, 5, 0.35],
  ["44%", 29, 6, 0.4],
  ["70%", 28, 5, 0.35],
];

function Bulles() {
  return POS_BULLES.map(([left, top, d, op], i) => (
    <span
      key={i}
      aria-hidden="true"
      style={{
        position: "absolute",
        left,
        top,
        width: d,
        height: d,
        borderRadius: "50%",
        border: "1.5px solid #fff",
        background: "transparent",
        opacity: op,
      }}
    />
  ));
}

function ombreChip(active, lisere) {
  const parts = [];
  if (lisere) parts.push("inset 0 0 0 1px #7CC4BF55");
  if (active) {
    parts.push("0 0 0 2px rgba(242,246,250,0.6)");
    parts.push("0 6px 14px rgba(0,0,0,0.35)");
  }
  return parts.length ? parts.join(", ") : "none";
}

function stylePastille(active) {
  return {
    boxSizing: "border-box",
    borderRadius: 13,
    border: `1px solid ${active ? C.teal : C.filet}`,
    background: active ? C.teal : "transparent",
    color: active ? C.nuit : C.gris,
    ...fontCaps,
    fontSize: 12,
    letterSpacing: "0.15em",
    padding: "10px 16px",
    cursor: "pointer",
    transition: "all .15s",
  };
}

/* ---------- utilitaires ---------- */

function genId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function compresserImage(file, qualite = 0.8) {
  // Recadre systématiquement au format portrait 3:4 (centré) et redimensionne :
  // toutes les photos de la cave ont ainsi la même belle proportion.
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const RATIO = 3 / 4; // largeur / hauteur
        let sx = 0, sy = 0, sw = img.width, sh = img.height;
        if (sw / sh > RATIO) {
          const nw = sh * RATIO;
          sx = (sw - nw) / 2;
          sw = nw;
        } else {
          const nh = sw / RATIO;
          sy = (sh - nh) / 2;
          sh = nh;
        }
        const outW = Math.min(720, Math.round(sw));
        const outH = Math.round(outW / RATIO);
        const cv = document.createElement("canvas");
        cv.width = outW;
        cv.height = outH;
        cv.getContext("2d").drawImage(img, sx, sy, sw, sh, 0, 0, outW, outH);
        resolve(cv.toDataURL("image/jpeg", qualite));
      };
      img.onerror = () => reject(new Error("Image illisible"));
      img.src = e.target.result;
    };
    reader.onerror = () => reject(new Error("Lecture impossible"));
    reader.readAsDataURL(file);
  });
}

function noteGuideSur100(brut) {
  // Convertit la note d'un guide vers l'échelle /100, quelle que soit l'échelle d'origine
  if (!brut) return null;
  const n = brut.replace(",", ".");
  let m = n.match(/([\d.]+)\s*\/\s*100/);
  if (m) return Math.round(parseFloat(m[1]));
  m = n.match(/([\d.]+)\s*\/\s*20/);
  if (m) return Math.round(parseFloat(m[1]) * 5);
  m = n.match(/([\d.]+)\s*\/\s*10\b/);
  if (m) return Math.round(parseFloat(m[1]) * 10);
  const etoiles = (brut.match(/★/g) || []).length;
  if (etoiles) return [null, 82, 88, 94][Math.min(etoiles, 3)];
  m = n.match(/([\d.]+)/);
  if (m) {
    const v = parseFloat(m[1]);
    if (v >= 50 && v <= 100) return Math.round(v);
  }
  return null;
}

const LAVANDE = "#ADA2E8";
const VERT_PRET = "#6FCF8F";

function statutApogee(apogee) {
  // Détermine où l'on se situe dans la fenêtre de dégustation
  if (!apogee) return null;
  const a = apogee.toLowerCase();
  const annee = new Date().getFullYear();
  const ans = (apogee.match(/(19|20)\d{2}/g) || []).map(Number);
  if (a.includes("maintenant") || a.includes("dès à présent") || a.includes("a point") || a.includes("à point")) {
    if (ans.length >= 1 && annee > Math.max(...ans)) return { etat: "passe", label: "apogée passée" };
    return { etat: "pret", label: "à point" };
  }
  if (ans.length >= 2) {
    const [d, f] = [Math.min(...ans), Math.max(...ans)];
    if (annee < d) return { etat: "jeune", label: "encore jeune" };
    if (annee > f) return { etat: "passe", label: "apogée passée" };
    return { etat: "pret", label: "à point" };
  }
  if (ans.length === 1) {
    if (annee < ans[0]) return { etat: "jeune", label: "encore jeune" };
    return { etat: "pret", label: "à point" };
  }
  return null;
}

function SymboleApogee({ etat }) {
  if (etat === "pret") {
    return (
      <span
        style={{
          display: "inline-block",
          width: 9,
          height: 9,
          borderRadius: "50%",
          background: VERT_PRET,
          boxShadow: `0 0 6px ${VERT_PRET}66`,
          flexShrink: 0,
        }}
        aria-label="À point"
      />
    );
  }
  if (etat === "jeune") {
    return (
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" aria-label="Encore jeune" style={{ flexShrink: 0 }}>
        <path
          d="M6 3h12M6 21h12M7 3c0 5 4 6 5 9-1 3-5 4-5 9M17 3c0 5-4 6-5 9 1 3 5 4 5 9"
          stroke={OCRE}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (etat === "passe") {
    return (
      <span
        style={{
          display: "inline-block",
          width: 9,
          height: 9,
          borderRadius: "50%",
          border: `2px solid ${ROUGE_CARTE}`,
          boxSizing: "border-box",
          flexShrink: 0,
        }}
        aria-label="Apogée passée"
      />
    );
  }
  return null;
}

function infosMillesime(it) {
  // Millésime extrait (champ dédié ou détecté dans le détail) + appellation épurée
  const annee = it.millesime || (it.detail || "").match(/\b(19|20)\d{2}\b/)?.[0] || "";
  let appellation = it.detail || "";
  if (annee) {
    appellation = appellation
      .replace(new RegExp("\\s*[·,–-]?\\s*" + annee + "\\s*"), " ")
      .replace(/\s+·\s*$/, "")
      .trim();
  }
  return { annee, appellation };
}

function moyenne(avis) {
  const notes = (avis || []).filter((a) => a.note > 0);
  if (notes.length === 0) return null;
  return notes.reduce((s, a) => s + a.note, 0) / notes.length;
}

// Image d'attente (photo de l'étiquette pas encore arrivée) : fond neutre, sans requête
const ATTENTE_PHOTO =
  "data:image/svg+xml;utf8," +
  encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 3 4"><rect width="3" height="4" fill="#1a3150"/></svg>');

function srcAffiche(it) {
  // Photo officielle (via le relais /api/photo) si disponible et lisible, sinon la photo prise ;
  // la photo prise arrive après la liste (chargement au fur et à mesure, 20/12/2026) : image d'attente en attendant.
  if (it.photoOff && !it._offKO) return `/api/photo?u=${encodeURIComponent(it.photoOff)}`;
  return it.photo || ATTENTE_PHOTO;
}

// Connexion CARNET (posée par le voile d'index.html) : le serveur de PARTAGE la vérifie à chaque appel (20/12/2026).
function jetonAcces() {
  try {
    const o = JSON.parse(localStorage.getItem("partage.acces") || "null");
    return (o && o.jeton) || "";
  } catch {
    return "";
  }
}

async function apiJson(url, options = {}) {
  const headers = { ...(options.headers || {}) };
  const j = jetonAcces();
  if (j) headers["x-acces"] = j;
  const r = await fetch(url, { ...options, headers });
  if (!r.ok) {
    const e = new Error(`API ${url} : ${r.status}`);
    e.code = r.status;
    throw e;
  }
  return r.json();
}

/* ---------- pictos au trait (esprit FIDAL Apps) ---------- */

function PictoCave({ taille = 56, couleur = C.teal }) {
  // Logo : bouteille bourguignonne + verre à moitié plein (vin ocre)
  return (
    <svg width={taille} height={taille} viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <path
        d="M15.3 1.5h3.9M15.3 1.5v5.5c0 6.2-4.3 8-4.3 14.2v20.5a2.8 2.8 0 0 0 2.8 2.8h6.9a2.8 2.8 0 0 0 2.8-2.8V21.2c0-6.2-4.3-8-4.3-14.2V1.5"
        stroke={couleur}
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M13.3 30.5h7.9M13.3 35h4.5" stroke={couleur} strokeWidth="2.2" strokeLinecap="round" opacity="0.65" />
      <path d="M30.8 22.8h10.4c-.9 3.1-2.6 4.9-5.2 5.4-2.6-.5-4.3-2.3-5.2-5.4z" fill={OCRE} opacity="0.9" />
      <path
        d="M29.5 17h13c0 6.2-2.2 10.3-6.5 11.1v9.4m0 0h-4.6m4.6 0h4.6"
        stroke={couleur}
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function PictoBouteille({ taille = 22, couleur = C.teal }) {
  // Bouteille bourguignonne seule (formulaire)
  return (
    <svg width={taille} height={taille} viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <path
        d="M21.3 2.5h5.5M21.3 2.5v6c0 6.6-5 8.4-5 15v18a3 3 0 0 0 3 3h9.4a3 3 0 0 0 3-3v-18c0-6.6-5-8.4-5-15v-6"
        stroke={couleur}
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M19 32h10M19 36.8h5.6" stroke={couleur} strokeWidth="2.4" strokeLinecap="round" opacity="0.65" />
    </svg>
  );
}

const ROUGE_CARTE = "#E2604C";

// Position approximative des vignobles sur la carte stylisée (viewBox 0 0 100 100)
const REGIONS_CARTE = [
  ["bordeaux", 30.2, 63.5],
  ["bordelais", 30.2, 63.5],
  ["médoc", 28.4, 60.0],
  ["saint-émilion", 33.1, 63.0],
  ["bourgogne", 66.4, 42.2],
  ["chablis", 59.5, 34.6],
  ["côte de nuits", 67.2, 40.7],
  ["côte de beaune", 66.4, 42.2],
  ["beaujolais", 65.0, 51.2],
  ["mâcon", 66.4, 49.2],
  ["champagne", 60.6, 22.7],
  ["alsace", 83.3, 32.0],
  ["loire", 38.7, 38.7],
  ["sancerre", 53.0, 39.3],
  ["muscadet", 23.7, 40.4],
  ["anjou", 30.3, 37.9],
  ["touraine", 38.7, 38.7],
  ["vouvray", 39.4, 38.5],
  ["rhône", 66.4, 62.6],
  ["hermitage", 66.4, 61.2],
  ["châteauneuf", 66.4, 71.1],
  ["côte-rôtie", 66.2, 57.3],
  ["provence", 74.2, 76.5],
  ["bandol", 72.5, 80.0],
  ["languedoc", 57.5, 76.5],
  ["roussillon", 53.4, 84.4],
  ["sud-ouest", 40.8, 72.6],
  ["cahors", 43.7, 67.3],
  ["madiran", 33.7, 76.0],
  ["gascogne", 34.1, 74.5],
  ["jurançon", 31.4, 78.7],
  ["jura", 72.7, 43.5],
  ["savoie", 74.2, 56.1],
  ["cognac", 31.9, 55.2],
  ["charentes", 31.9, 55.2],
  ["armagnac", 34.7, 73.1],
  ["corse", 93.6, 89.1],
];

function pointRegion(region) {
  const r = (region || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  if (!r) return null;
  for (const [nom, x, y] of REGIONS_CARTE) {
    const n = nom.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    if (r.includes(n)) return { x, y };
  }
  return null;
}

function CarteFrance({ region, taille = 64 }) {
  const pt = pointRegion(region);
  if (!pt) return null;
  return (
    <svg width={taille} height={taille} viewBox="0 0 100 100" fill="none" aria-label={`Vignoble : ${region}`}>
      {/* France métropolitaine (contour géographique réel simplifié) */}
      <path
        d="M81.8 37.6 L74.9 46.6 L73.9 50.9 L76.2 50.0 L76.2 48.6 L79.6 48.4 L81.2 53.0 L79.6 54.9 L82.1 58.0 L81.4 59.9 L78.4 60.9 L81.0 63.6 L79.9 66.5 L80.9 69.3 L85.5 69.9 L84.4 73.7 L79.2 77.3 L78.5 79.7 L75.2 81.1 L69.8 79.3 L69.6 77.9 L66.6 76.9 L66.5 78.1 L65.2 78.0 L60.9 76.0 L54.8 80.5 L55.3 86.8 L47.5 87.7 L45.7 85.1 L38.8 82.7 L38.5 84.4 L30.3 83.5 L29.0 81.7 L24.4 80.9 L24.8 78.8 L22.5 78.5 L24.4 75.1 L25.7 66.3 L27.4 65.3 L26.3 64.1 L25.6 65.5 L27.5 56.3 L25.8 55.1 L26.6 49.4 L21.9 47.4 L19.7 44.2 L20.8 42.2 L19.0 41.2 L19.6 39.9 L17.0 39.7 L17.9 37.7 L15.2 37.8 L14.6 37.1 L16.1 36.3 L14.2 36.1 L13.1 37.9 L13.1 35.2 L12.6 36.2 L11.4 34.4 L11.0 35.7 L10.4 34.1 L10.4 35.1 L8.3 34.8 L6.5 32.9 L6.1 34.7 L4.8 34.7 L4.1 32.4 L2.4 32.4 L5.5 31.3 L3.1 30.0 L6.7 30.3 L4.3 29.6 L5.5 28.5 L2.0 28.7 L3.7 26.6 L7.5 25.7 L8.3 26.9 L10.6 24.6 L13.5 24.2 L13.2 25.4 L13.9 24.8 L16.1 28.0 L18.6 26.1 L20.7 28.0 L21.1 26.0 L25.0 26.6 L23.6 25.5 L23.6 20.9 L21.1 16.0 L25.6 16.3 L26.5 19.6 L33.5 20.2 L36.3 18.8 L34.5 18.1 L35.4 16.1 L45.3 11.6 L44.6 4.9 L51.1 2.8 L52.7 6.3 L55.1 5.7 L58.9 10.4 L62.2 10.7 L62.1 13.8 L65.5 13.4 L66.3 11.7 L66.5 15.4 L70.6 18.2 L75.8 18.1 L79.1 21.5 L83.9 21.3 L89.1 23.3 L84.7 31.6 L84.8 36.9 L83.5 38.3 Z"
        fill="#0E1C2E"
        stroke="#3A557A"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
      {/* Corse */}
      <path d="M96.9 92.4 L96.0 96.8 L94.9 97.0 L92.8 95.3 L93.7 94.1 L92.0 93.6 L92.9 92.1 L91.6 92.1 L92.6 90.6 L91.2 88.8 L92.3 85.5 L96.4 84.4 L97.1 81.2 L98.0 89.2 Z" fill="#0E1C2E" stroke="#3A557A" strokeWidth="1.1" strokeLinejoin="round" />
      {/* Zone du vignoble */}
      <circle cx={pt.x} cy={pt.y} r="9" fill={ROUGE_CARTE} opacity="0.25" />
      <circle cx={pt.x} cy={pt.y} r="4.5" fill={ROUGE_CARTE} />
    </svg>
  );
}

function Coeur({ plein, taille = 18 }) {
  return (
    <svg width={taille} height={taille} viewBox="0 0 24 24" fill={plein ? OCRE : "none"} aria-hidden="true">
      <path
        d="M12 20.5C7 16.5 3.5 13.3 3.5 9.6 3.5 7 5.5 5 8 5c1.6 0 3.1.8 4 2.1C12.9 5.8 14.4 5 16 5c2.5 0 4.5 2 4.5 4.6 0 3.7-3.5 6.9-8.5 10.9z"
        stroke={plein ? OCRE : C.gris}
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/* ---------- 15/12/2026 : notes, régions, pastilles ---------- */

// « Wine-Searcher (agrégat critiques) » → « Wine-Searcher » : le nom complet reste au survol
function guideCourt(g) {
  const c = String(g || "").replace(/\s*\([^)]*\)\s*/g, " ").replace(/\s+/g, " ").trim();
  return c || "Critique";
}

// Régions harmonisées : « Bordeaux (Libournais) » et « Bordeaux - Libournais » deviennent « Bordeaux – Libournais » ;
// sans région, la cuvée effervescente ou le mot « champagne » donnent « Champagne » ; sinon « Autres régions »
function regionPropre(it) {
  let r = String(it.region || "").trim();
  if (!r) {
    const t = [it.nom, it.detail, it.couleur].join(" ").toLowerCase();
    if (/champagne|efferv|cr[ée]mant/.test(t)) return "Champagne";
    const pt = REGIONS_CARTE.find(([n]) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").includes(n.normalize("NFD").replace(/[̀-ͯ]/g, "")));
    if (pt) return pt[0].charAt(0).toUpperCase() + pt[0].slice(1);
    return "Autres régions";
  }
  r = r
    .replace(/\s*\(([^)]+)\)/g, " – $1")
    .replace(/\s+[-–—]\s+/g, " – ")
    .replace(/\s+/g, " ")
    .trim();
  return r.charAt(0).toUpperCase() + r.slice(1);
}

function couleurDe(it) {
  const c = (it.couleur || "").toLowerCase();
  const t = [it.nom, it.detail].join(" ").toLowerCase();
  if (c.includes("efferv") || /champagne|cr[ée]mant/.test(c + " " + t)) return ["Bulles", "#2A4A6E"];
  if (c.includes("rouge")) return ["Rouge", "#7A2333"];
  if (c.includes("blanc")) return ["Blanc", "#A88A3A"];
  if (c.includes("ros")) return ["Rosé", "#C25E70"];
  return null;
}

function PastilleNote({ libelle, valeur, titre, accent, petite }) {
  return (
    <span
      title={titre || libelle}
      style={{
        display: "inline-flex",
        flexDirection: petite ? "row" : "column",
        alignItems: petite ? "baseline" : "flex-start",
        gap: petite ? 6 : 1,
        padding: petite ? "4px 9px" : "6px 12px",
        borderRadius: 10,
        background: accent ? `${OCRE}1F` : `${C.teal}14`,
        border: `1px solid ${accent ? OCRE + "55" : C.teal + "40"}`,
        minWidth: petite ? 0 : 74,
      }}
    >
      <span style={{ ...fontCaps, fontSize: 8.5, letterSpacing: petite ? "0.1em" : "0.16em", color: C.gris, whiteSpace: "nowrap", maxWidth: petite ? 92 : 120, overflow: "hidden", textOverflow: "ellipsis" }}>
        {petite && libelle === "FIDAL Notaires" ? "FIDAL" : libelle}
      </span>
      <span style={{ ...fontBody, fontWeight: 700, fontSize: petite ? 14 : 17, color: accent ? OCRE : C.teal, lineHeight: 1.1 }}>
        {valeur}
        <span style={{ fontSize: petite ? 10 : 11, fontWeight: 600, color: C.grisFonce }}>/100</span>
      </span>
    </span>
  );
}

function Notes({ it, petite }) {
  const nGuide = noteGuideSur100(it.noteGuide);
  const moy = moyenne(it.avis);
  const nbAvis = (it.avis || []).filter((a) => a.note > 0).length;
  if (!it.noteGuide && moy === null) {
    return <span style={{ color: C.grisFonce, fontSize: 12, ...fontSerifIt }}>Pas encore noté</span>;
  }
  return (
    <span style={{ display: "inline-flex", gap: petite ? 6 : 8, flexWrap: "wrap", alignItems: "stretch" }}>
      {it.noteGuide &&
        (nGuide !== null ? (
          <PastilleNote libelle={guideCourt(it.guide)} titre={it.guide || "Guide"} valeur={nGuide} petite={petite} />
        ) : (
          <span title={it.guide} style={{ color: C.teal, fontSize: 12, alignSelf: "center" }}>
            {guideCourt(it.guide)} · {it.noteGuide}
          </span>
        ))}
      {moy !== null && (
        <PastilleNote
          libelle="FIDAL Notaires"
          titre={`Moyenne de l'étude, ${nbAvis} avis`}
          valeur={Math.round(moy * 10)}
          accent
          petite={petite}
        />
      )}
    </span>
  );
}

function Pictogramme({ nom, taille = 18, couleur = "currentColor" }) {
  const p = {
    loupe: "M10.5 18a7.5 7.5 0 1 1 0-15 7.5 7.5 0 0 1 0 15zm5.3-2.2L21 21",
    filtres: "M4 6h16M7 12h10M10 18h4",
    grille: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
    liste: "M4 6h16M4 12h16M4 18h16",
    livre: "M5 4h10a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h10",
    croix: "M6 6l12 12M18 6L6 18",
    appareil: "M4 8h3l2-3h6l2 3h3v11H4zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z",
  }[nom];
  return (
    <svg width={taille} height={taille} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d={p} stroke={couleur} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const CSS_CAVE = `
  .pa button:disabled { opacity: .45; cursor: default; }
  .pa button:focus-visible, .pa input:focus-visible, .pa textarea:focus-visible, .pa select:focus-visible { outline: 2px solid ${C.teal}; outline-offset: 2px; }
  .pa-entete { position: sticky; top: 0; z-index: 20; background: ${C.fond}EE; backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px); border-bottom: 1px solid ${C.filet}; padding-top: env(safe-area-inset-top, 0px); }
  .pa-largeur { max-width: 1180px; margin: 0 auto; padding-left: 20px; padding-right: 20px; box-sizing: border-box; }
  .pa-titre { display: flex; align-items: center; gap: 14px; padding-top: 14px; padding-bottom: 12px; transition: padding .3s ease; }
  .pa-replie .pa-titre { padding-top: 8px; padding-bottom: 8px; }
  .pa-sous { transition: opacity .25s ease, max-height .3s ease; max-height: 30px; overflow: hidden; }
  .pa-replie .pa-sous { opacity: 0; max-height: 0; }
  .pa-outils { display: grid; grid-template-rows: 1fr; transition: grid-template-rows .35s ease, opacity .25s ease; }
  .pa-outils > div { overflow: hidden; }
  .pa-replie .pa-outils { grid-template-rows: 0fr; opacity: 0; pointer-events: none; }
  .pa-barre { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; padding-bottom: 12px; }
  .pa-recherche { flex: 1 1 220px; min-width: 180px; position: relative; }
  .pa-recherche input { width: 100%; box-sizing: border-box; background: ${C.nuit}; border: 1px solid ${C.filet}; border-radius: 999px; color: ${C.blanc}; padding: 9px 14px 9px 36px; font: 14px 'Open Sans', sans-serif; outline: none; }
  .pa-recherche input:focus { border-color: ${C.teal}; }
  .pa-recherche svg { position: absolute; left: 12px; top: 50%; transform: translateY(-50%); }
  .pa-puce { border: 1px solid ${C.filet}; background: transparent; color: ${C.gris}; border-radius: 999px; padding: 7px 13px; font: 600 12px 'Open Sans', sans-serif; letter-spacing: .04em; cursor: pointer; display: inline-flex; align-items: center; gap: 7px; transition: all .15s; white-space: nowrap; }
  .pa-puce:hover { border-color: ${C.teal}88; color: ${C.blanc}; }
  .pa-puce.actif { background: ${C.teal}; border-color: ${C.teal}; color: ${C.nuit}; }
  .pa-puce .pa-rond { width: 9px; height: 9px; border-radius: 50%; display: inline-block; }
  .pa-icone { border: 1px solid ${C.filet}; background: transparent; color: ${C.gris}; width: 36px; height: 36px; border-radius: 10px; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; }
  .pa-icone.actif { color: ${C.teal}; border-color: ${C.teal}88; background: ${C.teal}14; }
  .pa-panneau { display: grid; grid-template-rows: 0fr; transition: grid-template-rows .3s ease; }
  .pa-panneau.ouvert { grid-template-rows: 1fr; }
  .pa-panneau > div { overflow: hidden; }
  .pa-grille { display: grid; gap: 18px; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); }
  .pa { overflow-x: clip; }
  .pa-liste { display: grid; grid-template-columns: minmax(0, 1fr); gap: 10px; max-width: 820px; margin: 0 auto; }
  .pa-ligne, .pa-carte { min-width: 0; }
  .pa-carte { cursor: pointer; overflow: hidden; display: flex; flex-direction: column; transition: transform .18s ease, box-shadow .18s ease, border-color .18s; }
  .pa-carte:hover { transform: translateY(-3px); border-color: ${C.teal}55 !important; box-shadow: 0 16px 34px rgba(0,0,0,.35) !important; }
  .pa-ligne { cursor: pointer; transition: border-color .15s; }
  .pa-ligne:hover { border-color: ${C.teal}55 !important; }
  .pa-attente { background: linear-gradient(90deg, ${C.carteB} 0%, ${C.carteH} 50%, ${C.carteB} 100%); background-size: 200% 100%; animation: paLueur 1.4s ease-in-out infinite; border-radius: 8px; }
  @keyframes paLueur { 0% { background-position: 100% 0; } 100% { background-position: -100% 0; } }
  .pa-voile-fiche { position: fixed; inset: 0; z-index: 40; background: rgba(6,14,26,.78); backdrop-filter: blur(4px); display: flex; justify-content: center; align-items: flex-start; overflow-y: auto; padding: 40px 16px; animation: paApparait .2s ease; }
  @keyframes paApparait { from { opacity: 0; } to { opacity: 1; } }
  .pa-fiche { width: 100%; max-width: 760px; animation: paMonte .25s ease; }
  @keyframes paMonte { from { transform: translateY(14px); opacity: 0; } to { transform: none; opacity: 1; } }
  .pa-form { animation: paMonte .3s ease; }
  .pa-couleurs { display: flex; gap: 6px; flex-wrap: wrap; }
  @media (max-width: 640px) {
    .pa-long { display: none; }
    .pa-titre h1 { font-size: 19px !important; }
    .pa-sous { display: none; }
    .pa-couleurs { flex-wrap: nowrap; overflow-x: auto; max-width: 100%; scrollbar-width: none; flex: 1 1 100%; }
    .pa-couleurs::-webkit-scrollbar { display: none; }
    .pa-barre { gap: 8px; }
    .pa-barre > div:last-child { margin-left: 0 !important; width: 100%; justify-content: flex-end; }
    .pa-grille { grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 12px; }
    .pa-carte .pa-photo { height: 160px !important; }
    .pa-carte .pa-notes-carte > span > span:nth-child(n+2) { display: none !important; }
    .pa-nom-personne { display: none; }
    .pa-notes-ligne > span > span:nth-child(n+2) { display: none !important; }
    .pa-notes-ligne > span > span:first-child { flex-direction: column !important; align-items: center !important; gap: 1px !important; padding: 4px 8px !important; }
    .pa-ligne h3 { white-space: normal !important; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; line-height: 1.25; }
    .pa-voile-fiche { padding: 0; }
    .pa-fiche > article { border-radius: 0 !important; min-height: 100vh; }
    .pa-fiche-corps { flex-direction: column; align-items: center; }
  }
`;

function CarteAttente({ grille }) {
  if (!grille) {
    return (
      <div style={{ ...tuile, display: "flex", gap: 12, padding: 12, alignItems: "center" }}>
        <div className="pa-attente" style={{ width: 46, height: 60 }} />
        <div style={{ flex: 1 }}>
          <div className="pa-attente" style={{ height: 12, width: "60%", marginBottom: 8 }} />
          <div className="pa-attente" style={{ height: 10, width: "40%" }} />
        </div>
      </div>
    );
  }
  return (
    <div style={{ ...tuile, overflow: "hidden" }}>
      <div className="pa-attente pa-photo" style={{ height: 210, borderRadius: 0 }} />
      <div style={{ padding: 14 }}>
        <div className="pa-attente" style={{ height: 12, width: "75%", marginBottom: 9 }} />
        <div className="pa-attente" style={{ height: 10, width: "50%", marginBottom: 14 }} />
        <div className="pa-attente" style={{ height: 30, width: "60%" }} />
      </div>
    </div>
  );
}

/* ============================================================ */

export default function App() {
  const [ecran, setEcran] = useState("cave"); // cave | catalogue
  // la personne connectée vient de CARNET (voile d'accès d'index.html)
  const [personne, setPersonne] = useState(() => (window.PARTAGE_PERSONNE ? window.PARTAGE_PERSONNE.nom : ""));
  const prenom = personne;
  const [items, setItems] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState("");
  const [tri, setTri] = useState("recents"); // recents | aimes | notes
  const [recherche, setRecherche] = useState("");
  const [filtreCouleur, setFiltreCouleur] = useState("");
  const [filtreRegion, setFiltreRegion] = useState("");
  const [filtresOuverts, setFiltresOuverts] = useState(false);
  const [vue, setVue] = useState(() => {
    try {
      return localStorage.getItem("pa:vue") || "grille";
    } catch {
      return "grille";
    }
  }); // grille | liste
  const [ficheId, setFicheId] = useState(null);
  const [formOuvert, setFormOuvert] = useState(false);
  const [zoom, setZoom] = useState(null);
  const [aimes, setAimes] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("pa:aimes") || "{}");
    } catch {
      return {};
    }
  });
  const [avisOuvert, setAvisOuvert] = useState(null);
  const [editionId, setEditionId] = useState(null);
  const [eNom, setENom] = useState("");
  const [eDetail, setEDetail] = useState("");
  const [eRegion, setERegion] = useState("");
  const [eCouleur, setECouleur] = useState("");
  const [aNote, setANote] = useState(0);
  const [aTexte, setATexte] = useState("");
  const [enregistrement, setEnregistrement] = useState(false);

  // formulaire d'ajout
  const [fPhoto, setFPhoto] = useState(null);
  const [fNom, setFNom] = useState("");
  const [fDetail, setFDetail] = useState("");
  const [fInfos, setFInfos] = useState(null); // identification de l'étiquette
  const [analyse, setAnalyse] = useState(false);
  const [fSensations, setFSensations] = useState([]);
  const [fNote, setFNote] = useState(0); // 0 = pas encore notée
  const [fCommentaire, setFCommentaire] = useState("");
  const fichierRef = useRef(null);
  const formRef = useRef(null);

  useEffect(() => {
    const ecoute = (e) => setPersonne(e.detail ? e.detail.nom : "");
    window.addEventListener("partage-acces", ecoute);
    if (window.PARTAGE_PERSONNE) setPersonne(window.PARTAGE_PERSONNE.nom);
    return () => window.removeEventListener("partage-acces", ecoute);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem("pa:vue", vue);
    } catch {}
  }, [vue]);

  // Échap ferme la fiche ou l'agrandissement
  useEffect(() => {
    const k = (e) => {
      if (e.key !== "Escape") return;
      if (zoom) setZoom(null);
      else if (ficheId) setFicheId(null);
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [zoom, ficheId]);

  // fiche ouverte : la page derrière ne défile plus
  useEffect(() => {
    document.body.style.overflow = ficheId ? "hidden" : "";
  }, [ficheId]);

  /* ---------- la cave (Postgres, via le serveur) : chargée dès l'ouverture, pendant la connexion ---------- */

  // La liste arrive d'abord SANS les photos prises (légère, affichée tout de suite) ;
  // les photos suivent ensuite par paquets de 12, dans l'ordre de la cave.
  const tourCharge = useRef(0);
  async function chargerCave() {
    const tour = ++tourCharge.current;
    setChargement(true);
    setErreur("");
    let liste = [];
    try {
      const data = await apiJson("/api/items");
      liste = Array.isArray(data.items) ? data.items : [];
      setItems(liste);
    } catch (e) {
      // pas encore connecté (voile en cours) : la cave se rechargera à l'ouverture de l'accès
      if (e.code !== 401) setErreur("La cave n'a pas pu être ouverte. Réessayez dans un instant.");
      setChargement(false);
      return;
    }
    setChargement(false);
    const ids = liste.filter((x) => x.aPhoto && !x.photo).map((x) => x.id);
    for (let i = 0; i < ids.length; i += 12) {
      if (tour !== tourCharge.current) return; // un rechargement plus récent a pris le relais
      try {
        const d = await apiJson("/api/items?photos=" + encodeURIComponent(ids.slice(i, i + 12).join(",")));
        const ph = d.photos || {};
        setItems((prev) => prev.map((x) => (ph[x.id] && !x.photo ? { ...x, photo: ph[x.id] } : x)));
      } catch {
        /* un paquet manqué : les cartes gardent l'image d'attente */
      }
    }
  }

  // la photo officielle ne s'affiche pas : on bascule sur la photo prise (ou l'image d'attente jusqu'à son arrivée)
  function secoursPhoto(it) {
    if (it._offKO) return;
    setItems((prev) => prev.map((x) => (x.id === it.id ? { ...x, _offKO: true } : x)));
  }

  // accès ouvert par le voile CARNET : (re)charger la cave avec la connexion
  useEffect(() => {
    const ouvert = () => chargerCave();
    window.addEventListener("partage-acces", ouvert);
    return () => window.removeEventListener("partage-acces", ouvert);
  }, []);

  useEffect(() => {
    chargerCave();
  }, []);

  /* ---------- nouveau rapport : le haut se replie, le formulaire vient sous les yeux ---------- */

  function ouvrirFormulaire() {
    setFicheId(null);
    setFiltresOuverts(false);
    setFormOuvert(true);
    setTimeout(() => window.scrollTo({ top: 0, behavior: "smooth" }), 30);
  }
  function fermerFormulaire() {
    setFormOuvert(false);
  }

  /* ---------- identification de l'étiquette ---------- */

  async function analyserEtiquette(dataUrl) {
    setAnalyse(true);
    setFInfos(null);
    try {
      const base64 = dataUrl.split(",")[1];
      const j = await apiJson("/api/identify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: base64 }),
      });
      if (j && (j.nom || j.appellation)) {
        setFInfos(j);
        if (j.nom) setFNom(j.nom);
        const detail = [j.appellation, j.millesime].filter(Boolean).join(" · ");
        if (detail) setFDetail(detail);
      }
    } catch {
      /* identification impossible : saisie manuelle */
    }
    setAnalyse(false);
  }

  /* ---------- publication ---------- */

  async function publierBouteille() {
    if (!fPhoto || !fNom.trim()) return;
    setEnregistrement(true);
    setErreur("");
    try {
      const avisInitial = [];
      if (fNote > 0 || fCommentaire.trim()) {
        avisInitial.push({ par: prenom || "Anonyme", note: fNote, texte: fCommentaire.trim(), date: Date.now() });
      }
      const it = {
        id: genId(),
        nom: fNom.trim(),
        detail: fDetail.trim(),
        region: fInfos?.region || "",
        couleur: fInfos?.couleur || "",
        millesime: fInfos?.millesime || "",
        guide: fInfos?.guide || "",
        noteGuide: fInfos?.noteGuide || "",
        commentaireGuide: fInfos?.commentaireGuide || "",
        prixMoyen: fInfos?.prixMoyen || "",
        accords: fInfos?.accords || "",
        apogee: fInfos?.apogee || "",
        photoOff: fInfos?.photoUrl && /^https:\/\//.test(fInfos.photoUrl) ? fInfos.photoUrl : "",
        sensations: fSensations,
        photo: fPhoto,
        par: prenom || "Anonyme",
        date: Date.now(),
        likes: 0,
        avis: avisInitial,
      };
      await apiJson("/api/items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "create", item: it }),
      });
      setItems((prev) => [it, ...prev]);
      setFPhoto(null);
      setFNom("");
      setFDetail("");
      setFInfos(null);
      setFSensations([]);
      setFNote(0);
      setFCommentaire("");
      setFormOuvert(false);
    } catch {
      setErreur("Partage impossible — la photo est peut-être trop lourde. Réessayez.");
    }
    setEnregistrement(false);
  }

  async function aimer(id) {
    if (aimes[id]) return;
    const it = items.find((x) => x.id === id);
    if (!it) return;
    const maj = { ...it, likes: (it.likes || 0) + 1 };
    const nouveauxAimes = { ...aimes, [id]: true };
    setAimes(nouveauxAimes);
    localStorage.setItem("pa:aimes", JSON.stringify(nouveauxAimes));
    setItems((prev) => prev.map((x) => (x.id === id ? maj : x)));
    try {
      await apiJson("/api/items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "like", id }),
      });
    } catch {
      /* silencieux */
    }
  }

  async function publierAvis(id) {
    if (!aTexte.trim() || aNote === 0) return;
    setEnregistrement(true);
    const it = items.find((x) => x.id === id);
    if (!it) return;
    const avis = { par: prenom || "Anonyme", note: aNote, texte: aTexte.trim(), date: Date.now() };
    const maj = { ...it, avis: [...(it.avis || []), avis] };
    setItems((prev) => prev.map((x) => (x.id === id ? maj : x)));
    setAvisOuvert(null);
    setANote(0);
    setATexte("");
    try {
      await apiJson("/api/items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "avis", id, avis }),
      });
    } catch {
      setErreur("L'avis n'a pas pu être enregistré.");
    }
    setEnregistrement(false);
  }

  function estProprietaire(it) {
    return !!prenom && (prenom === it.par || prenom === "Jean-François Dumetz");
  }

  async function retirerBouteille(id) {
    if (!window.confirm("Retirer définitivement cette bouteille de la masse ?")) return;
    setFicheId(null);
    setItems((prev) => prev.filter((x) => x.id !== id));
    try {
      await apiJson("/api/items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "delete", id }),
      });
    } catch {
      setErreur("La suppression n'a pas pu être enregistrée.");
      chargerCave();
    }
  }

  async function corrigerBouteille(id) {
    if (!eNom.trim()) return;
    setEnregistrement(true);
    const champs = { nom: eNom.trim(), detail: eDetail.trim(), region: eRegion.trim(), couleur: eCouleur };
    setItems((prev) => prev.map((x) => (x.id === id ? { ...x, ...champs } : x)));
    setEditionId(null);
    try {
      await apiJson("/api/items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "update", id, item: champs, nom: champs.nom, detail: champs.detail }),
      });
    } catch {
      setErreur("La correction n'a pas pu être enregistrée.");
      chargerCave();
    }
    setEnregistrement(false);
  }

  const triés = [...items].sort((a, b) => {
    if (tri === "aimes") return (b.likes || 0) - (a.likes || 0);
    if (tri === "notes") return (moyenne(b.avis) || 0) - (moyenne(a.avis) || 0);
    return b.date - a.date;
  });

  const regionsPresentes = [...new Set(items.map(regionPropre))].sort((a, b) => {
    if (a === "Autres régions") return 1;
    if (b === "Autres régions") return -1;
    return a.localeCompare(b, "fr");
  });

  const filtrés = triés.filter((it) => {
    if (filtreCouleur) {
      const c = ((it.couleur || "") + " " + (couleurDe(it) || [""])[0]).toLowerCase();
      const cle = filtreCouleur === "efferv" ? "bulles" : filtreCouleur;
      if (!c.includes(cle) && !(filtreCouleur === "efferv" && c.includes("efferv"))) return false;
    }
    if (filtreRegion && regionPropre(it) !== filtreRegion) return false;
    const q = recherche.trim().toLowerCase();
    if (q) {
      const txt = [it.nom, it.detail, it.region, regionPropre(it), it.par, (it.sensations || []).join(" ")]
        .join(" ")
        .toLowerCase();
      if (!txt.includes(q)) return false;
    }
    return true;
  });

  const nbFiltres = (tri !== "recents" ? 1 : 0) + (filtreRegion ? 1 : 0);
  const fiche = ficheId ? items.find((x) => x.id === ficheId) : null;

  /* ---------- catalogue imprimable ---------- */

  if (ecran === "catalogue") {
    const NAVY = "#13233A";
    const parRegion = {};
    for (const it of [...items].sort((a, b) => (moyenne(b.avis) || 0) - (moyenne(a.avis) || 0))) {
      const r = regionPropre(it);
      (parRegion[r] = parRegion[r] || []).push(it);
    }
    const regions = Object.keys(parRegion).sort((a, b) => {
      if (a === "Autres régions") return 1;
      if (b === "Autres régions") return -1;
      return a.localeCompare(b, "fr");
    });
    return (
      <div style={{ background: "#FFFFFF", color: NAVY, minHeight: "100vh", ...fontBody }}>
        <style>{`
          @media print {
            .no-print { display: none !important; }
            article { break-inside: avoid; }
            @page { margin: 18mm; }
          }
        `}</style>

        {/* barre d'actions (masquée à l'impression) */}
        <div
          className="no-print"
          style={{
            display: "flex",
            gap: 10,
            justifyContent: "flex-end",
            padding: "16px 24px",
            borderBottom: "1px solid #E3E8EF",
          }}
        >
          <button
            onClick={() => setEcran("cave")}
            style={{ ...boutonLigne, color: NAVY, border: `1px solid ${NAVY}55` }}
          >
            Retour à la cave
          </button>
          <button onClick={() => window.print()} style={{ ...boutonPlein, background: NAVY, color: "#fff" }}>
            Imprimer / PDF
          </button>
        </div>

        <div style={{ maxWidth: 760, margin: "0 auto", padding: "36px 24px 60px" }}>
          <header style={{ textAlign: "center", marginBottom: 36 }}>
            <h1 style={{ ...fontCaps, fontSize: 24, letterSpacing: "0.28em", margin: 0, color: NAVY }}>
              PARTAGE AMIABLE
            </h1>
            <p style={{ ...fontSerifIt, fontSize: 17, color: "#5E7287", margin: "6px 0 0" }}>
              Catalogue de la cave · {new Date().toLocaleDateString("fr-FR")}
            </p>
            <p style={{ ...fontCaps, fontSize: 9, letterSpacing: "0.3em", color: "#9AA8B8", margin: "10px 0 0" }}>
              FIDAL NOTAIRES · {items.length} BOUTEILLE{items.length > 1 ? "S" : ""}
            </p>
          </header>

          {regions.map((r) => (
            <section key={r} style={{ marginBottom: 30 }}>
              <h2
                style={{
                  ...fontCaps,
                  fontSize: 12,
                  letterSpacing: "0.24em",
                  color: NAVY,
                  borderBottom: `2px solid ${NAVY}`,
                  paddingBottom: 6,
                  margin: "0 0 16px",
                }}
              >
                {r}
              </h2>
              {parRegion[r].map((it) => {
                const moy = moyenne(it.avis);
                return (
                  <article key={it.id} style={{ display: "flex", gap: 14, marginBottom: 18 }}>
                    <img
                      src={srcAffiche(it)}
                      alt=""
                      onError={(e) => {
                        secoursPhoto(it);
                      }}
                      style={{
                        width: 44,
                        height: 58,
                        objectFit: "cover",
                        borderRadius: 6,
                        border: "1px solid #E3E8EF",
                        flexShrink: 0,
                      }}
                    />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: "flex", alignItems: "baseline", gap: 10, flexWrap: "wrap" }}>
                        <strong style={{ ...fontCaps, fontSize: 12, letterSpacing: "0.1em" }}>{it.nom}</strong>
                        {it.detail && (
                          <span style={{ ...fontSerifIt, fontSize: 13.5, color: "#5E7287" }}>{it.detail}</span>
                        )}
                      </div>
                      <p style={{ fontSize: 11.5, color: "#8A97A8", margin: "3px 0" }}>
                        {[it.couleur, it.prixMoyen ? `≈ ${it.prixMoyen}` : "", it.apogee ? `à boire ${it.apogee}${statutApogee(it.apogee) ? " (" + statutApogee(it.apogee).label + ")" : ""}` : "", it.accords ? `accords : ${it.accords}` : ""]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                      {(it.noteGuide || moy !== null) && (
                        <p style={{ fontSize: 12.5, margin: "3px 0", color: NAVY }}>
                          {it.noteGuide && (
                            <strong>
                              {it.guide ? `${guideCourt(it.guide)} · ` : ""}
                              {noteGuideSur100(it.noteGuide) !== null ? `${noteGuideSur100(it.noteGuide)}/100` : it.noteGuide}
                            </strong>
                          )}
                          {it.noteGuide && moy !== null && " — "}
                          {moy !== null &&
                            `FIDAL Notaires : ${Math.round(moy * 10)}/100 (${it.avis.filter((a) => a.note > 0).length} avis)`}
                        </p>
                      )}
                      {it.commentaireGuide && (
                        <p style={{ ...fontSerifIt, fontSize: 13, color: "#5E7287", margin: "3px 0" }}>
                          « {it.commentaireGuide} »
                        </p>
                      )}
                      {(it.avis || [])
                        .filter((a) => a.texte)
                        .map((a, i) => (
                          <p key={i} style={{ fontSize: 12, color: "#5E7287", margin: "3px 0" }}>
                            <span style={{ ...fontCaps, fontSize: 9.5, letterSpacing: "0.12em", color: NAVY }}>
                              {a.par}
                            </span>
                            {a.note > 0 ? ` — ${a.note}/10` : ""} : <em style={fontSerifIt}>{a.texte}</em>
                          </p>
                        ))}
                      <p style={{ fontSize: 10.5, color: "#9AA8B8", margin: "4px 0 0" }}>
                        Rapporté par {it.par} le {new Date(it.date).toLocaleDateString("fr-FR")}
                      </p>
                    </div>
                  </article>
                );
              })}
            </section>
          ))}

          <footer style={{ ...fontCaps, fontSize: 8.5, letterSpacing: "0.26em", color: "#9AA8B8", textAlign: "center", marginTop: 40 }}>
            FIDAL NOTAIRES · L'ABUS D'ALCOOL EST DANGEREUX POUR LA SANTÉ
          </footer>
        </div>
      </div>
    );
  }

  /* ---------- éléments de carte : appelés comme des fonctions (et non <Composant />), pour que la fiche et ses
     champs ne soient pas recréés à chaque frappe ---------- */

  function Photo({ it, hauteur, className }) {
    return (
      <div
        className={className}
        style={{
          height: hauteur,
          background: it.photoOff ? "#FFFFFF" : C.nuit,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          overflow: "hidden",
          position: "relative",
        }}
      >
        <img
          src={srcAffiche(it)}
          alt={it.nom}
          loading="lazy"
          onError={(e) => {
            secoursPhoto(it);
          }}
          style={{
            width: "100%",
            height: "100%",
            objectFit: it.photoOff ? "contain" : "cover",
            padding: it.photoOff ? 10 : 0,
            boxSizing: "border-box",
          }}
        />
      </div>
    );
  }

  function Apogee({ it, court }) {
    const st = statutApogee(it.apogee);
    if (!it.apogee) return null;
    return (
      <span style={{ display: "inline-flex", alignItems: "center", gap: 6, color: LAVANDE, fontSize: 12.5, ...fontBody }}>
        {st && <SymboleApogee etat={st.etat} />}
        {court ? (st ? st.label : it.apogee) : `À boire : ${it.apogee}`}
        {!court && st && <span style={{ color: C.grisFonce, fontStyle: "italic" }}> — {st.label}</span>}
      </span>
    );
  }

  function CarteGrille({ it }) {
    const { annee, appellation } = infosMillesime(it);
    const coul = couleurDe(it);
    return (
      <article key={it.id} className="pa-carte" style={tuile} onClick={() => setFicheId(it.id)}>
        <div style={{ position: "relative" }}>
          {Photo({ it, hauteur: 210, className: "pa-photo" })}
          {coul && (
            <span
              style={{
                position: "absolute",
                left: 10,
                top: 10,
                ...fontCaps,
                fontSize: 9,
                letterSpacing: "0.14em",
                padding: "4px 9px",
                borderRadius: 999,
                background: coul[1],
                color: "#fff",
                boxShadow: "0 2px 6px rgba(0,0,0,.3)",
              }}
            >
              {coul[0]}
            </span>
          )}
          <span
            style={{
              position: "absolute",
              right: 10,
              top: 10,
              display: "inline-flex",
              alignItems: "center",
              gap: 4,
              padding: "3px 8px",
              borderRadius: 999,
              background: "rgba(11,26,44,.78)",
              color: C.blanc,
              fontSize: 11.5,
            }}
          >
            <Coeur plein={!!aimes[it.id]} taille={13} /> {it.likes || 0}
          </span>
          {annee && (
            <span
              style={{
                position: "absolute",
                right: 10,
                bottom: 10,
                ...fontTitre,
                fontSize: 18,
                padding: "2px 10px",
                borderRadius: 8,
                background: "rgba(11,26,44,.82)",
                color: C.blanc,
              }}
            >
              {annee}
            </span>
          )}
        </div>
        <div style={{ padding: "13px 14px 14px", display: "flex", flexDirection: "column", gap: 7, flex: 1 }}>
          <h3
            style={{
              ...fontTitre,
              fontSize: 16.5,
              lineHeight: 1.25,
              margin: 0,
              color: C.blanc,
              display: "-webkit-box",
              WebkitLineClamp: 2,
              WebkitBoxOrient: "vertical",
              overflow: "hidden",
            }}
          >
            {it.nom}
          </h3>
          {appellation && (
            <p style={{ ...fontSerifIt, color: C.gris, fontSize: 13, margin: 0, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
              {appellation}
            </p>
          )}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, minHeight: 18 }}>
            {Apogee({ it, court: true })}
            {it.prixMoyen && <span style={{ color: C.teal, fontWeight: 700, fontSize: 13, whiteSpace: "nowrap" }}>≈ {it.prixMoyen}</span>}
          </div>
          <div className="pa-notes-carte" style={{ marginTop: "auto", paddingTop: 4 }}>
            <Notes it={it} petite />
          </div>
        </div>
      </article>
    );
  }

  function LigneListe({ it }) {
    const coul = couleurDe(it);
    return (
      <article key={it.id} className="pa-ligne" onClick={() => setFicheId(it.id)} style={{ ...tuile, borderRadius: 12 }}>
        <div style={{ display: "flex", gap: 12, padding: 10, alignItems: "center" }}>
          <img
            src={srcAffiche(it)}
            alt={it.nom}
            loading="lazy"
            onError={(e) => {
              secoursPhoto(it);
            }}
            style={{
              width: 46,
              height: 60,
              objectFit: it.photoOff ? "contain" : "cover",
              borderRadius: 8,
              flexShrink: 0,
              background: it.photoOff ? "#FFFFFF" : C.nuit,
              padding: it.photoOff ? 2 : 0,
              boxSizing: "border-box",
            }}
          />
          {coul && <span title={coul[0]} style={{ width: 4, alignSelf: "stretch", borderRadius: 2, background: coul[1], flexShrink: 0 }} />}
          <div style={{ flex: 1, minWidth: 0 }}>
            <h3 style={{ ...fontTitre, fontSize: 15, margin: 0, color: C.blanc, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
              {it.nom}
            </h3>
            <p style={{ ...fontSerifIt, color: C.gris, fontSize: 12.5, margin: "2px 0 0", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
              {[it.detail, regionPropre(it)].filter(Boolean).join(" · ")}
            </p>
          </div>
          <div className="pa-notes-ligne" style={{ flexShrink: 0 }}>
            <Notes it={it} petite />
          </div>
        </div>
      </article>
    );
  }

  /* ---------- la fiche d'une bouteille (s'ouvre par-dessus la cave) ---------- */

  function Fiche({ it }) {
    const moy = moyenne(it.avis);
    const { annee, appellation } = infosMillesime(it);
    return (
      <div className="pa-voile-fiche" onClick={() => setFicheId(null)}>
        <div className="pa-fiche" onClick={(e) => e.stopPropagation()}>
          <article style={{ ...tuile, overflow: "hidden", background: `linear-gradient(170deg, ${C.carteH} 0%, ${C.nuit} 100%)` }}>
            <div style={{ display: "flex", justifyContent: "flex-end", padding: "10px 10px 0" }}>
              <button className="pa-icone" aria-label="Fermer" onClick={() => setFicheId(null)}>
                <Pictogramme nom="croix" />
              </button>
            </div>
            <div className="pa-fiche-corps" style={{ display: "flex", gap: 22, padding: "0 22px 18px" }}>
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12, flexShrink: 0 }}>
                <img
                  src={srcAffiche(it)}
                  alt={it.nom}
                  onError={(e) => {
                    secoursPhoto(it);
                  }}
                  onClick={(e) => setZoom(e.currentTarget.src)}
                  style={{
                    width: 180,
                    height: 240,
                    objectFit: it.photoOff ? "contain" : "cover",
                    borderRadius: 12,
                    cursor: "zoom-in",
                    background: it.photoOff ? "#FFFFFF" : C.nuit,
                    padding: it.photoOff ? 8 : 0,
                    boxSizing: "border-box",
                    boxShadow: "0 12px 28px rgba(0,0,0,.35)",
                  }}
                />
                <CarteFrance region={it.region || regionPropre(it)} taille={96} />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ ...fontCaps, color: C.grisFonce, fontSize: 9.5, letterSpacing: "0.2em", margin: "0 0 6px" }}>
                  {[regionPropre(it), it.couleur].filter(Boolean).join(" · ")}
                </p>
                <h2 style={{ ...fontTitre, fontSize: 25, lineHeight: 1.2, margin: "0 0 4px", color: C.blanc }}>{it.nom}</h2>
                {appellation && <p style={{ ...fontSerifIt, color: C.gris, fontSize: 15, margin: "0 0 8px" }}>{appellation}</p>}
                {(annee || it.prixMoyen) && (
                  <div style={{ display: "flex", alignItems: "baseline", gap: 16, margin: "0 0 12px" }}>
                    {annee && <span style={{ ...fontTitre, color: C.blanc, fontSize: 24 }}>{annee}</span>}
                    {it.prixMoyen && <span style={{ color: C.teal, fontWeight: 700, fontSize: 16 }}>≈ {it.prixMoyen}</span>}
                  </div>
                )}
                <div style={{ margin: "0 0 14px" }}>
                  <Notes it={it} />
                </div>
                {it.apogee && (
                  <p style={{ margin: "0 0 10px" }}>
                    {Apogee({ it })}
                  </p>
                )}
                {it.sensations && it.sensations.length > 0 && (
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6, margin: "0 0 10px" }}>
                    {it.sensations.map((sn) => (
                      <span key={sn} style={{ fontSize: 11.5, padding: "3px 10px", borderRadius: 999, color: C.teal, border: `1px solid ${C.teal}55` }}>
                        {sn}
                      </span>
                    ))}
                  </div>
                )}
                {it.commentaireGuide && (
                  <p style={{ ...fontSerifIt, color: C.gris, fontSize: 14, margin: "0 0 10px", borderLeft: `2px solid ${C.teal}55`, paddingLeft: 12 }}>
                    « {it.commentaireGuide} »{it.guide ? <span style={{ fontStyle: "normal", color: C.grisFonce, fontSize: 12 }}> — {it.guide}</span> : ""}
                  </p>
                )}
                {it.accords && (
                  <p style={{ color: C.gris, fontSize: 13, margin: "0 0 8px" }}>
                    <span style={{ ...fontCaps, fontSize: 9, letterSpacing: "0.18em", color: C.grisFonce }}>Accords </span> {it.accords}
                  </p>
                )}
                <p style={{ color: C.grisFonce, fontSize: 11.5, margin: "12px 0 0" }}>
                  Rapporté par {it.par} · {new Date(it.date).toLocaleDateString("fr-FR")}
                  {moy !== null && ` · ${(it.avis || []).filter((a) => a.note > 0).length} avis`}
                </p>
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 14, borderTop: `1px solid ${C.filet}`, padding: "12px 22px", flexWrap: "wrap" }}>
              <button
                onClick={() => aimer(it.id)}
                style={{ background: "transparent", border: "none", cursor: aimes[it.id] ? "default" : "pointer", display: "flex", alignItems: "center", gap: 6, color: C.gris, fontSize: 13, padding: 0, ...fontBody }}
              >
                <Coeur plein={!!aimes[it.id]} /> {it.likes || 0}
              </button>
              {estProprietaire(it) && (
                <>
                  <button
                    onClick={() => {
                      setEditionId(editionId === it.id ? null : it.id);
                      setENom(it.nom);
                      setEDetail(it.detail || "");
                      setERegion(it.region || regionPropre(it).replace("Autres régions", ""));
                      setECouleur(it.couleur || "");
                    }}
                    style={{ background: "transparent", border: "none", cursor: "pointer", color: C.gris, fontSize: 12.5, padding: 0, textDecoration: "underline", ...fontBody }}
                  >
                    Modifier
                  </button>
                  <button
                    onClick={() => retirerBouteille(it.id)}
                    style={{ background: "transparent", border: "none", cursor: "pointer", color: "#E08A79", fontSize: 12.5, padding: 0, textDecoration: "underline", ...fontBody }}
                  >
                    Retirer
                  </button>
                </>
              )}
              <button
                style={{ ...boutonLigne, padding: "8px 16px", fontSize: 10.5, marginLeft: "auto" }}
                onClick={() => {
                  setAvisOuvert(avisOuvert === it.id ? null : it.id);
                  setANote(0);
                  setATexte("");
                }}
              >
                {avisOuvert === it.id ? "Annuler" : "Donner un avis"}
              </button>
            </div>

            {/* correction par le rapporteur : nom, appellation, région et couleur */}
            {editionId === it.id && (
              <div style={{ borderTop: `1px solid ${C.filet}`, padding: "16px 22px", background: C.nuit + "88" }}>
                <input style={{ ...champ, marginBottom: 10 }} placeholder="Domaine, cuvée…" value={eNom} onChange={(e) => setENom(e.target.value)} />
                <input style={{ ...champ, marginBottom: 10 }} placeholder="Appellation · millésime" value={eDetail} onChange={(e) => setEDetail(e.target.value)} />
                <div style={{ display: "flex", gap: 10, marginBottom: 12, flexWrap: "wrap" }}>
                  <input
                    style={{ ...champ, flex: "2 1 200px", width: "auto" }}
                    placeholder="Région (ex. Champagne, Bordeaux – Médoc)"
                    list="pa-regions"
                    value={eRegion}
                    onChange={(e) => setERegion(e.target.value)}
                  />
                  <datalist id="pa-regions">
                    {regionsPresentes.filter((r) => r !== "Autres régions").map((r) => (
                      <option key={r} value={r} />
                    ))}
                  </datalist>
                  <select style={{ ...champ, flex: "1 1 120px", width: "auto" }} value={eCouleur} onChange={(e) => setECouleur(e.target.value)}>
                    <option value="">Couleur…</option>
                    <option value="rouge">Rouge</option>
                    <option value="blanc">Blanc</option>
                    <option value="rosé">Rosé</option>
                    <option value="effervescent">Effervescent</option>
                  </select>
                </div>
                <button style={{ ...boutonPlein, padding: "9px 18px", fontSize: 12 }} onClick={() => corrigerBouteille(it.id)} disabled={enregistrement || !eNom.trim()}>
                  Enregistrer la correction
                </button>
              </div>
            )}

            {/* avis existants */}
            {it.avis && it.avis.length > 0 && (
              <div style={{ borderTop: `1px solid ${C.filet}`, padding: "14px 22px", display: "grid", gap: 12 }}>
                {it.avis.map((a, i) => (
                  <div key={i}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <span style={{ ...fontCaps, fontSize: 10, color: C.teal, letterSpacing: "0.16em" }}>{a.par}</span>
                      {a.note > 0 && <span style={{ color: OCRE, fontWeight: 700, fontSize: 13 }}>{a.note}/10</span>}
                    </div>
                    {a.texte && <p style={{ ...fontSerifIt, color: C.gris, fontSize: 14, margin: "4px 0 0" }}>{a.texte}</p>}
                  </div>
                ))}
              </div>
            )}

            {/* saisie d'un avis */}
            {avisOuvert === it.id && (
              <div style={{ borderTop: `1px solid ${C.filet}`, padding: "16px 22px", background: C.nuit + "88" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 10 }}>
                  <input
                    type="range"
                    min="1"
                    max="10"
                    step="1"
                    value={aNote || 1}
                    onChange={(e) => setANote(Number(e.target.value))}
                    style={{ flex: 1, accentColor: C.teal, cursor: "pointer" }}
                    aria-label="Note de 1 à 10"
                  />
                  <span style={{ ...fontCaps, fontSize: 18, letterSpacing: "0.06em", color: aNote > 0 ? OCRE : C.grisFonce, minWidth: 64, textAlign: "right" }}>
                    {aNote > 0 ? `${aNote}/10` : "—"}
                  </span>
                </div>
                <textarea
                  style={{ ...champ, minHeight: 64, resize: "vertical", marginBottom: 10 }}
                  placeholder="Votre commentaire de dégustation…"
                  value={aTexte}
                  onChange={(e) => setATexte(e.target.value)}
                />
                <button style={{ ...boutonPlein, padding: "9px 18px", fontSize: 12 }} onClick={() => publierAvis(it.id)} disabled={enregistrement || !aTexte.trim() || aNote === 0}>
                  {enregistrement ? "Publication…" : "Publier l'avis"}
                </button>
              </div>
            )}
          </article>
        </div>
      </div>
    );
  }

  /* ---------- la cave ---------- */

  return (
    <div className="pa" style={{ ...fondTexture, minHeight: "100vh", color: C.blanc, ...fontBody }}>
      <style>{CSS_CAVE}</style>

      {/* en-tête collant ; il se replie quand le formulaire « Nouveau rapport » est ouvert */}
      <header className={"pa-entete" + (formOuvert ? " pa-replie" : "")}>
        <div className="pa-largeur">
          <div className="pa-titre">
            <PictoCave taille={formOuvert ? 30 : 38} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <h1 style={{ ...fontTitre, fontSize: formOuvert ? 19 : 23, margin: 0, letterSpacing: "0.05em", transition: "font-size .3s" }}>
                Partage Amiable
              </h1>
              <p className="pa-sous" style={{ ...fontSerifIt, color: C.gris, fontSize: 13.5, margin: "1px 0 0" }}>
                D'authentiques bons choix · {items.length} bouteille{items.length > 1 ? "s" : ""} en partage
              </p>
            </div>
            {prenom && (
              <span className="pa-nom-personne" style={{ color: C.gris, fontSize: 12.5, marginRight: 4 }} title="Connecté par CARNET">
                {prenom}
              </span>
            )}
            {formOuvert ? (
              <button style={{ ...boutonLigne, display: "inline-flex", alignItems: "center", gap: 6 }} onClick={fermerFormulaire}>
                <Pictogramme nom="croix" taille={14} /> Fermer
              </button>
            ) : (
              <button style={{ ...boutonPlein, display: "inline-flex", alignItems: "center", gap: 8 }} onClick={ouvrirFormulaire}>
                <Pictogramme nom="appareil" taille={16} /> <span className="pa-long">Nouveau </span>rapport
              </button>
            )}
          </div>

          {/* barre unique : recherche, couleurs, filtres, vue */}
          <div className="pa-outils">
            <div>
              <div className="pa-barre">
                <label className="pa-recherche">
                  <Pictogramme nom="loupe" taille={16} couleur={C.grisFonce} />
                  <input
                    type="search"
                    placeholder="Rechercher un vin, une appellation, un associé…"
                    value={recherche}
                    onChange={(e) => setRecherche(e.target.value)}
                    aria-label="Rechercher"
                  />
                </label>
                <div className="pa-couleurs">
                  {COULEURS.map(([k, lib, bg]) => (
                    <button key={lib} className={"pa-puce" + (filtreCouleur === k ? " actif" : "")} onClick={() => setFiltreCouleur(k)} aria-pressed={filtreCouleur === k}>
                      {k && <span className="pa-rond" style={{ background: k === "efferv" ? "transparent" : bg, border: k === "efferv" ? "1.5px solid #CFE3F5" : "none" }} />}
                      {lib}
                    </button>
                  ))}
                </div>
                <div style={{ display: "flex", gap: 6, marginLeft: "auto" }}>
                  <button className={"pa-puce" + (filtresOuverts || nbFiltres ? " actif" : "")} onClick={() => setFiltresOuverts((v) => !v)} aria-expanded={filtresOuverts}>
                    <Pictogramme nom="filtres" taille={14} /> Filtres{nbFiltres ? ` · ${nbFiltres}` : ""}
                  </button>
                  <button className={"pa-icone" + (vue === "grille" ? " actif" : "")} title="Vue en grille" aria-label="Vue en grille" onClick={() => setVue("grille")}>
                    <Pictogramme nom="grille" taille={16} />
                  </button>
                  <button className={"pa-icone" + (vue === "liste" ? " actif" : "")} title="Vue en liste" aria-label="Vue en liste" onClick={() => setVue("liste")}>
                    <Pictogramme nom="liste" taille={16} />
                  </button>
                  <button className="pa-icone" title="Catalogue imprimable" aria-label="Catalogue imprimable" onClick={() => setEcran("catalogue")}>
                    <Pictogramme nom="livre" taille={16} />
                  </button>
                </div>
              </div>

              {/* panneau déplié par « Filtres » : tri et région */}
              <div className={"pa-panneau" + (filtresOuverts ? " ouvert" : "")}>
                <div>
                  <div style={{ display: "flex", gap: 28, flexWrap: "wrap", padding: "2px 0 14px" }}>
                    <div>
                      <div style={{ ...labelBloc, fontSize: 9.5, margin: "0 0 8px" }}>Trier par</div>
                      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                        {[
                          ["recents", "Plus récents"],
                          ["aimes", "Plus aimés"],
                          ["notes", "Mieux notés"],
                        ].map(([k, lib]) => (
                          <button key={k} className={"pa-puce" + (tri === k ? " actif" : "")} onClick={() => setTri(k)}>
                            {lib}
                          </button>
                        ))}
                      </div>
                    </div>
                    {regionsPresentes.length > 1 && (
                      <div style={{ flex: 1, minWidth: 260 }}>
                        <div style={{ ...labelBloc, fontSize: 9.5, margin: "0 0 8px" }}>Région</div>
                        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                          <button className={"pa-puce" + (filtreRegion === "" ? " actif" : "")} onClick={() => setFiltreRegion("")}>
                            Toutes
                          </button>
                          {regionsPresentes.map((r) => (
                            <button key={r} className={"pa-puce" + (filtreRegion === r ? " actif" : "")} onClick={() => setFiltreRegion(r)}>
                              {r}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* formulaire : nouveau rapport */}
      {formOuvert && (
        <div className="pa-largeur">
          <section ref={formRef} className="pa-form" style={{ ...tuile, maxWidth: 640, margin: "20px auto 0", padding: 22 }}>
            <h2 style={{ ...fontTitre, fontSize: 20, color: C.blanc, margin: "0 0 4px" }}>Rapport à la masse</h2>
            <p style={{ ...fontSerifIt, color: C.gris, fontSize: 13.5, margin: "0 0 16px" }}>
              Photographiez l'étiquette : le vin est identifié pour vous.
            </p>
            <input
              ref={fichierRef}
              type="file"
              accept="image/*"
              capture="environment"
              style={{ display: "none" }}
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                try {
                  const img = await compresserImage(f);
                  setFPhoto(img);
                  analyserEtiquette(img);
                } catch {
                  setErreur("La photo n'a pas pu être lue.");
                }
                e.target.value = "";
              }}
            />

            {/* 1 — La photo, toujours visible */}
            <div
              onClick={() => fichierRef.current?.click()}
              style={{
                border: fPhoto ? `1px solid ${C.filet}` : `1.5px dashed ${C.teal}66`,
                borderRadius: 14,
                height: fPhoto ? "auto" : 180,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
                overflow: "hidden",
                background: C.nuit,
              }}
            >
              {fPhoto ? (
                <img src={fPhoto} alt="Étiquette" style={{ width: "100%", display: "block", maxHeight: 360, objectFit: "contain" }} />
              ) : (
                <span style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
                  <Pictogramme nom="appareil" taille={34} couleur={C.teal} />
                  <span style={{ ...fontCaps, fontSize: 10.5, color: C.teal, letterSpacing: "0.2em" }}>Photographier l'étiquette</span>
                </span>
              )}
            </div>
            {fPhoto && (
              <p style={{ ...fontSerifIt, color: C.grisFonce, fontSize: 12.5, margin: "6px 0 0", textAlign: "center" }}>
                Touchez la photo pour la reprendre
              </p>
            )}

            {fPhoto && (
              <div style={{ marginTop: 16 }}>
                {/* 2 — Les précisions, pré-remplies par la lecture de l'étiquette */}
                {analyse ? (
                  <p style={{ ...fontSerifIt, color: C.teal, fontSize: 14, margin: "0 0 12px" }}>
                    Lecture de l'étiquette et identification du vin…
                  </p>
                ) : (
                  fInfos &&
                  (fInfos.nom || fInfos.appellation) && (
                    <p style={{ ...fontSerifIt, color: C.gris, fontSize: 13.5, margin: "0 0 12px" }}>
                      Identifié{fInfos.confiance === "basse" ? " (à vérifier)" : ""}
                      {(() => {
                        const l = [
                          fInfos.region,
                          fInfos.couleur,
                          fInfos.noteGuide ? `${guideCourt(fInfos.guide)} ${fInfos.noteGuide}` : "",
                          fInfos.prixMoyen ? `≈ ${fInfos.prixMoyen}` : "",
                        ].filter(Boolean);
                        return l.length ? " : " + l.join(" · ") : "";
                      })()}{" "}
                      — corrigez si besoin.
                    </p>
                  )
                )}
                <input style={{ ...champ, marginBottom: 10 }} placeholder="Domaine, cuvée…" value={fNom} onChange={(e) => setFNom(e.target.value)} />
                <input style={{ ...champ, marginBottom: 18 }} placeholder="Appellation · millésime" value={fDetail} onChange={(e) => setFDetail(e.target.value)} />

                {/* 3 — Sensations : une ou deux parmi les 9 du type de vin */}
                <h3 style={{ ...fontCaps, fontSize: 10, color: C.teal, letterSpacing: "0.22em", margin: "0 0 10px" }}>
                  Sensations <span style={{ color: C.grisFonce }}>· une ou deux</span>
                </h3>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 20 }}>
                  {sensationsPour(fInfos?.couleur).map((sn) => {
                    const actif = fSensations.includes(sn);
                    return (
                      <button
                        key={sn}
                        className={"pa-puce" + (actif ? " actif" : "")}
                        onClick={() =>
                          setFSensations((prev) => {
                            if (prev.includes(sn)) return prev.filter((x) => x !== sn);
                            if (prev.length < 2) return [...prev, sn];
                            return [prev[1], sn];
                          })
                        }
                      >
                        {sn}
                      </button>
                    );
                  })}
                </div>

                {/* 4 — La note */}
                <h3 style={{ ...fontCaps, fontSize: 10, color: C.teal, letterSpacing: "0.22em", margin: "0 0 10px" }}>Votre note</h3>
                <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 20 }}>
                  <input
                    type="range"
                    min="1"
                    max="10"
                    step="1"
                    value={fNote || 1}
                    onChange={(e) => setFNote(Number(e.target.value))}
                    style={{ flex: 1, accentColor: C.teal, cursor: "pointer" }}
                    aria-label="Note de 1 à 10"
                  />
                  <span style={{ ...fontCaps, fontSize: 20, letterSpacing: "0.06em", color: fNote > 0 ? OCRE : C.grisFonce, minWidth: 74, textAlign: "right" }}>
                    {fNote > 0 ? `${fNote}/10` : "—"}
                  </span>
                </div>

                {/* 5 — Complément éventuel */}
                <textarea
                  style={{ ...champ, minHeight: 70, resize: "vertical", marginBottom: 18 }}
                  placeholder="Un mot sur ce vin… (facultatif)"
                  value={fCommentaire}
                  onChange={(e) => setFCommentaire(e.target.value)}
                />

                {/* 6 — Partage */}
                <button style={{ ...boutonPlein, width: "100%" }} onClick={publierBouteille} disabled={enregistrement || !fNom.trim()}>
                  {enregistrement ? "Partage en cours…" : `Partager${prenom ? " au nom de " + prenom : ""}`}
                </button>
              </div>
            )}
          </section>
        </div>
      )}

      {erreur && (
        <div className="pa-largeur">
          <p style={{ margin: "14px auto 0", color: OCRE, fontSize: 13, textAlign: "center" }}>
            {erreur}{" "}
            <button onClick={chargerCave} style={{ background: "transparent", border: "none", color: C.teal, textDecoration: "underline", cursor: "pointer", font: "inherit" }}>
              Réessayer
            </button>
          </p>
        </div>
      )}

      {/* la cave */}
      <main className="pa-largeur" style={{ paddingTop: 22, paddingBottom: 40 }}>
        {chargement ? (
          <div className={vue === "grille" ? "pa-grille" : "pa-liste"} aria-label="Ouverture de la cave…">
            {Array.from({ length: vue === "grille" ? 8 : 6 }).map((_, i) => (
              <CarteAttente key={i} grille={vue === "grille"} />
            ))}
          </div>
        ) : filtrés.length === 0 ? (
          <div style={{ ...tuile, padding: "50px 20px", textAlign: "center", maxWidth: 640, margin: "0 auto" }}>
            <PictoCave taille={52} couleur={C.tealDim} />
            {items.length === 0 ? (
              <>
                <p style={{ ...fontSerifIt, color: C.gris, fontSize: 17, margin: "18px 0 6px" }}>La masse à partager est vide.</p>
                <p style={{ color: C.grisFonce, fontSize: 13, margin: 0 }}>Soyez le premier à faire rapport d'une bouteille.</p>
              </>
            ) : (
              <>
                <p style={{ ...fontSerifIt, color: C.gris, fontSize: 17, margin: "18px 0 6px" }}>Aucune bouteille ne correspond.</p>
                <p style={{ color: C.grisFonce, fontSize: 13, margin: 0 }}>Essayez d'élargir la recherche ou les filtres.</p>
              </>
            )}
          </div>
        ) : vue === "grille" ? (
          <div className="pa-grille">
            {filtrés.map((it) => CarteGrille({ it }))}
          </div>
        ) : (
          <div className="pa-liste">
            {filtrés.map((it) => LigneListe({ it }))}
          </div>
        )}
      </main>

      {fiche && Fiche({ it: fiche })}

      {/* zoom étiquette */}
      {zoom && (
        <div
          onClick={() => setZoom(null)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(8,17,30,0.94)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: "zoom-out",
            zIndex: 60,
            padding: 20,
          }}
        >
          <img src={zoom} alt="Étiquette en grand" style={{ maxWidth: "100%", maxHeight: "100%", borderRadius: 14 }} />
        </div>
      )}

      <footer style={{ borderTop: `1px solid ${C.filet}`, padding: "16px 20px", textAlign: "center" }}>
        <span style={{ ...fontCaps, fontSize: 9, color: C.grisFonce, letterSpacing: "0.26em" }}>
          FIDAL NOTAIRES · L'ABUS D'ALCOOL EST DANGEREUX POUR LA SANTÉ
        </span>
      </footer>
    </div>
  );
}

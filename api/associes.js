import * as XLSX from "xlsx";
import { getDrive, FICHIER_ASSOCIES_ID } from "./_drive.js";

// Petit cache en mémoire (réutilisé tant que l'instance serverless vit)
let cache = { liste: null, t: 0 };
const CACHE_MS = 5 * 60 * 1000;

/* 14/12/2026 (JFD : « dans PARTAGE j'ai une liste plus longue que celle des associés ») — la liste vient désormais de CARNET
   (associés ACTIFS, plus les testeurs « Test Maître »), comme HISTO et VITIS ; le fichier Excel du Drive ne sert plus qu'en secours, si CARNET
   n'est pas branché ou ne répond pas. Variables : CARNET_CLE (clé de lecture « partage » créée dans CARNET, obligatoire
   pour la nouvelle source) et CARNET_URL (facultative). */
const CARNET_URL = (process.env.CARNET_URL || "https://carnet-ivory.vercel.app").replace(/\/+$/, "");
const majuscules = (t) => String(t || "").trim().toLowerCase().replace(/(^|[\s'’-])(\p{L})/gu, (m, sep, l) => sep + l.toUpperCase());
async function associesCarnet() {
  const cle = process.env.CARNET_CLE || "";
  if (!cle) return null;
  const r = await fetch(CARNET_URL + "/api/carnet?action=lecture", { headers: { "x-carnet-cle": cle } });
  if (!r.ok) throw new Error("CARNET " + r.status);
  const d = await r.json();
  const liste = (d.personnes || [])
    // 14/12/2026 (JFD) : associés actifs + testeurs « Test Maître » (version complète des tests)
    .filter((p) => p.actif !== false && (p.categorie === "associe" || p.test_maitre === true))
    .map((p) => `${String(p.prenom || "").trim()} ${majuscules(p.nom)}`.trim())
    .filter(Boolean)
    .sort((a, b) => a.localeCompare(b, "fr"));
  return liste.length ? liste : null;
}

export default async function handler(req, res) {
  try {
    if (cache.liste && Date.now() - cache.t < CACHE_MS) {
      return res.status(200).json({ associes: cache.liste, cache: true, source: cache.source });
    }
    try {
      const deCarnet = await associesCarnet();
      if (deCarnet) {
        cache = { liste: deCarnet, t: Date.now(), source: "carnet" };
        return res.status(200).json({ associes: deCarnet, source: "carnet" });
      }
    } catch (e) { console.error("associes (CARNET):", e.message); }
    const drive = getDrive();
    const r = await drive.files.get(
      { fileId: FICHIER_ASSOCIES_ID, alt: "media" },
      { responseType: "arraybuffer" }
    );
    const wb = XLSX.read(Buffer.from(r.data), { type: "buffer" });
    const feuille = wb.Sheets[wb.SheetNames[0]];
    const lignes = XLSX.utils.sheet_to_json(feuille, { header: 1 });

    const associes = lignes
      .map((l) => {
        // Format attendu : NOM en colonne A, Prénom en colonne B (ou "NOM,Prénom" en A)
        let nom = "";
        let prenom = "";
        if (l.length >= 2 && l[0] && l[1]) {
          nom = String(l[0]).trim();
          prenom = String(l[1]).trim();
        } else if (l[0] && String(l[0]).includes(",")) {
          [nom, prenom] = String(l[0]).split(",").map((x) => x.trim());
        }
        if (!nom || !prenom) return null;
        const nomPropre = nom.charAt(0).toUpperCase() + nom.slice(1).toLowerCase();
        return `${prenom} ${nomPropre}`;
      })
      .filter(Boolean)
      .sort((a, b) => a.localeCompare(b, "fr"));

    cache = { liste: associes, t: Date.now(), source: "drive" };
    res.status(200).json({ associes, source: "drive" });
  } catch (e) {
    console.error("associes:", e.message);
    // En cas d'échec Drive, renvoyer le dernier cache connu s'il existe
    if (cache.liste) return res.status(200).json({ associes: cache.liste, cache: true });
    res.status(500).json({ error: "Liste des associés indisponible" });
  }
}

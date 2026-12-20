/* GARDE DU SERVEUR DE PARTAGE (20/12/2026, arbitrage de JFD du 15/12 : « on blinde tous nos outils »).
   Chaque appel de /api/items et /api/identify doit porter la connexion CARNET (en-tête « x-acces »,
   posée par l'écran à partir du voile d'accès). CARNET (action p_moi) doit la reconnaître, et la personne
   avoir PARTAGE, Test Maître ou être administrateur général — les mêmes droits que le voile de la page.
   Réponse de CARNET gardée 5 minutes par connexion (moins d'appels, cave plus rapide).
   CARNET injoignable : on laisse passer (une panne du service de connexion ne doit pas fermer la cave),
   et on le note dans les journaux. /api/photo n'est pas gardé : il ne relaie que des images publiques. */
const CARNET = "https://carnet-ivory.vercel.app/api/carnet";
const DUREE = 5 * 60 * 1000;
const memoire = new Map();

export async function verifierAcces(req, res) {
  const jeton = String(req.headers["x-acces"] || "").trim();
  if (!jeton) {
    res.status(401).json({ error: "connexion requise" });
    return false;
  }
  const vu = memoire.get(jeton);
  if (vu && Date.now() - vu.le < DUREE) {
    if (vu.ok) return true;
    res.status(vu.code).json({ error: vu.motif });
    return false;
  }
  let code = 200, motif = "";
  try {
    const r = await fetch(CARNET, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "p_moi", jeton }),
      signal: AbortSignal.timeout(6000),
    });
    const d = await r.json().catch(() => ({}));
    const a = d.acces || {};
    if (r.status === 423) { code = 423; motif = "l'étude est fermée à cette heure"; }
    else if (!r.ok) { code = 401; motif = "connexion expirée"; }
    else if (d.provisoire) { code = 403; motif = "mot de passe provisoire"; }
    else if (!(d.admin_general || Number(a.partage) > 0 || Number(a.fidaltestmaitre) > 0)) { code = 403; motif = "PARTAGE n'est pas ouvert à ce compte"; }
  } catch (e) {
    console.warn("[acces] CARNET injoignable, appel laissé passer :", String((e && e.message) || e));
    return true;
  }
  if (memoire.size > 500) memoire.clear();
  memoire.set(jeton, { le: Date.now(), ok: code === 200, code, motif });
  if (code === 200) return true;
  console.warn("[acces] refus " + code + " : " + motif);
  res.status(code).json({ error: motif });
  return false;
}

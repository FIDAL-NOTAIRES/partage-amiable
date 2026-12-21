import { verifierAcces } from "./_acces.js";

// Identification de l'étiquette : vision Claude + recherche web
// 21/12/2026 — claude-sonnet-4-6 sera retiré par Anthropic (au plus tôt le 17/02/2027) : passage à claude-sonnet-5-5,
// même réglage que MONETA et TRENTE (réflexion seulement entre les recherches, un repli sans réflexion si l'API la refuse).
// Modèle réglable par la variable ANTHROPIC_MODEL sur Vercel. Pas de modèle léger : arbitrage de JFD du 20/12 (qualité d'abord).
const MODELE = process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5";
// Retourne aussi la note d'un grand guide et une photo officielle si trouvées.
export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "POST uniquement" });
  if (!(await verifierAcces(req, res))) return;
  try {
    const { image } = req.body || {};
    if (!image) return res.status(400).json({ error: "image manquante" });
    if (!process.env.ANTHROPIC_API_KEY) {
      console.error("identify: ANTHROPIC_API_KEY absente de l'environnement");
      return res.status(500).json({ error: "clé API manquante" });
    }

    const envoyer = (corps) => fetchIA("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": process.env.ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify(corps),
    });
    const requete = {
        model: MODELE,
        thinking: { type: "between_tools" },
        max_tokens: 1500,
        messages: [
          {
            role: "user",
            content: [
              { type: "image", source: { type: "base64", media_type: "image/jpeg", data: image } },
              {
                type: "text",
                text:
                  "Voici la photo de l'étiquette d'une bouteille de vin. Lis tout ce qui est écrit dessus, " +
                  "puis identifie la référence exacte du vin grâce à une recherche web " +
                  "(producteur, cuvée, appellation officielle, millésime, couleur, région). " +
                  "Cherche aussi sur le web : 1) la note publiée par un guide reconnu, dans cet ordre de priorité : " +
                  "Guide Hachette des vins d'abord, puis Wine Advocate/Parker, puis RVF ou Bettane+Desseauve, puis Wine Spectator/Jancis Robinson " +
                  "(idéalement ce millésime, sinon un millésime proche en le précisant) ; " +
                  "2) le prix moyen constaté en euros (Wine-Searcher, iDealwine, cavistes en ligne) pour ce vin et ce format ; " +
                  "3) l'URL directe (https, finissant souvent par .jpg/.png/.webp) d'une photo officielle de la bouteille " +
                  "(site du domaine, caviste en ligne, importateur). " +
                  'Réponds UNIQUEMENT avec un objet JSON de la forme exacte : ' +
                  '{"nom":"Domaine/Château + cuvée","appellation":"appellation officielle","millesime":"AAAA",' +
                  '"couleur":"rouge|blanc|rosé|effervescent","region":"région viticole","producteur":"nom du producteur",' +
                  '"guide":"nom du guide (ex. Wine Advocate, RVF, Hachette)","noteGuide":"note telle que publiée (ex. 92/100, 16,5/20, ★★)",' +
                  '"commentaireGuide":"très court résumé du commentaire du guide, reformulé dans tes propres mots, 15 mots maximum, jamais de citation littérale",' +
                  '"prixMoyen":"prix moyen constaté, format court (ex. 25 €, 8-10 €, 120 €)",' +
                  '"accords":"2 ou 3 accords mets-vins, très courts (ex. gibier, fromages affinés)",' +
                  '"apogee":"fenêtre de dégustation conseillée (ex. 2026-2032, ou : à boire dès maintenant)",' +
                  '"photoUrl":"URL https directe de l\'image officielle","confiance":"haute|moyenne|basse"}. ' +
                  "Mets une chaîne vide pour tout champ introuvable ou incertain — ne jamais inventer une note ni une URL. " +
                  "Pas de backticks, pas de texte autour.",
              },
            ],
          },
        ],
        tools: [{ type: "web_search_20250305", name: "web_search" }],
    };
    let reponse = await envoyer(requete);

    // Lire en texte d'abord pour pouvoir logger même si ce n'est pas du JSON
    let brut = await reponse.text();
    // 21/12/2026 — repli unique : si l'API refuse le réglage de réflexion (modèle choisi par ANTHROPIC_MODEL), on renvoie sans lui
    if (reponse.status === 400 && /thinking/i.test(brut)) { const { thinking, ...sans } = requete; reponse = await envoyer(sans); brut = await reponse.text(); }
    let data;
    try {
      data = JSON.parse(brut);
    } catch {
      console.error("identify: réponse non-JSON, statut", reponse.status, "—", brut.slice(0, 300));
      return res.status(500).json({ error: "réponse inattendue d'Anthropic", statut: reponse.status });
    }

    if (!reponse.ok || data.error) {
      console.error("identify: Anthropic", reponse.status, JSON.stringify(data.error || data).slice(0, 400));
      return res.status(500).json({ error: "appel Anthropic refusé", detail: data.error?.message || reponse.status });
    }

    const texte = (data.content || [])
      .filter((b) => b.type === "text")
      .map((b) => b.text)
      .join("\n")
      .replace(/```json|```/g, "");
    const m = texte.match(/\{[\s\S]*\}/);
    if (!m) {
      console.error("identify: pas de JSON dans la réponse —", texte.slice(0, 300));
      return res.status(200).json({});
    }
    res.status(200).json(JSON.parse(m[0]));
  } catch (e) {
    console.error("identify:", e.message);
    res.status(500).json({ error: "Identification impossible" });
  }
}


/* PLAFOND MENSUEL DES APPELS PAYANTS (18/12/2026, JFD) — tenu par MORNING (/api/plafond) : 10 $ puis paliers de 5 $.
   Palier atteint et non validé par Jean-François Dumetz : l'appel à l'IA n'est pas fait, une réponse « refusée » (429)
   portant le motif est rendue à la place, et l'outil l'affiche comme toute erreur du service. Lecture gardée 60 s ;
   si MORNING ne répond pas, l'appel se fait normalement (une panne du relevé ne bloque pas l'étude). */
let _plafondLu = null;
async function fetchIA(url, options) {
  if (!_plafondLu || Date.now() - _plafondLu.le > 60000) {
    let bloque = false;
    try { const r = await fetch("https://connexion-omega.vercel.app/api/plafond", { signal: AbortSignal.timeout(5000) }); if (r.ok) bloque = !!(await r.json()).en_attente; } catch (e) { /* MORNING muet : on continue */ }
    _plafondLu = { le: Date.now(), bloque };
  }
  if (_plafondLu.bloque) {
    const message = "Plafond mensuel des appels payants atteint : en attente de validation par Jean-François Dumetz dans MORNING.";
    return new Response(JSON.stringify({ type: "error", error: { type: "plafond", message } }), { status: 429, headers: { "Content-Type": "application/json" } });
  }
  return fetch(url, options);
}

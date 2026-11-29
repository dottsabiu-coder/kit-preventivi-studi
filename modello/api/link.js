// Link per il paziente: conserva SOLO il report cifrato nel browser (AES-GCM).
// La chiave sta nella parte del link dopo "#", che non arriva mai al server.
// POST (segreteria, con codice): salva e restituisce l'identificativo.
// GET ?id=...: restituisce il testo cifrato, finché non scade.
import { put, get } from "@vercel/blob";
import { randomBytes } from "node:crypto";

const MAX = 3000000; // byte del testo cifrato (comprende radiografia e foto)

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  try {
    if (req.method === "POST") {
      const codice = process.env.REPORT_ACCESS_CODE;
      if (!codice) return res.status(503).json({ errore: "Link non ancora configurati su Vercel (REPORT_ACCESS_CODE)." });
      if (req.headers["x-codice"] !== codice) return res.status(401).json({ errore: "Codice di accesso non valido." });
      const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});
      const { iv, ct, scade } = body;
      if (typeof iv !== "string" || typeof ct !== "string") return res.status(400).json({ errore: "Contenuto non valido." });
      if (ct.length > MAX) return res.status(413).json({ errore: "Le immagini sono troppo pesanti: ne tolga una o usi un file più piccolo." });
      const giorni = Math.min(Math.max(Math.ceil((new Date(scade) - Date.now()) / 864e5), 1), 60);
      const id = randomBytes(9).toString("base64url");
      const exp = new Date(Date.now() + giorni * 864e5).toISOString();
      await put(`r/${id}.json`, JSON.stringify({ iv, ct, exp }), { access: "private", addRandomSuffix: false, contentType: "application/json", ttlDays: giorni + 1 });
      return res.status(200).json({ id, exp });
    }
    if (req.method === "GET") {
      const id = String(req.query.id || "");
      if (!/^[A-Za-z0-9_-]{12}$/.test(id)) return res.status(404).json({ errore: "Link non valido." });
      const r = await get(`r/${id}.json`, { access: "private" }).catch(() => null);
      if (!r || r.statusCode !== 200) return res.status(404).json({ errore: "Link non trovato." });
      const dati = JSON.parse(await new Response(r.stream).text());
      if (new Date(dati.exp) < new Date()) return res.status(410).json({ errore: "Link scaduto." });
      return res.status(200).json(dati);
    }
    return res.status(405).json({ errore: "Metodo non consentito." });
  } catch (e) {
    return res.status(500).json({ errore: "Errore interno." });
  }
}

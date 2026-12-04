import Anthropic from "@anthropic-ai/sdk";

// Lee el CÓDIGO impreso en una montura/lente de la óptica (en la varilla o el
// puente) y lo devuelve listo para registrar en el inventario. Acepta una o
// varias fotos (cada foto suele ser una montura distinta). La clave de
// Anthropic vive solo aquí (variable de entorno), nunca en el navegador.

const SYSTEM = `Eres un asistente que lee el CÓDIGO impreso en monturas y lentes de una óptica (OptiLatina). Cada montura trae un código impreso en la varilla (patilla) o en el puente, como por ejemplo "TR90 9784 55□18-138" o "LS226 55□18-145 C3".

Estructura típica del código:
- Material o línea de la montura (ej: TR90, que es un material), o un prefijo de modelo (ej: LS226).
- Número de modelo (ej: 9784).
- Medidas: calibre/ancho del lente □ puente - largo de la varilla (ej: 55□18-138 significa 55, 18 y 138 mm). El símbolo □ separa el calibre del puente; a veces viene escrito como 55-18-138 o 55 18 138.
- Color: a veces un código de color al final (ej: C1, C3).

Lee CADA código visible en las fotos (puede haber una o varias monturas). Si la misma montura aparece en varias fotos, devuélvela una sola vez.

Devuelve SOLO un objeto JSON válido, sin texto adicional, con esta forma exacta:
{
  "items": [
    { "codigo": "código completo tal como se lee (ej: TR90 9784 55-18-138)",
      "modelo": "modelo o línea (ej: TR90 9784, o LS226)",
      "medidas": "las medidas (ej: 55-18-138) o ''",
      "color": "código de color si aparece (ej: C3) o ''",
      "name": "nombre claro para el inventario (ej: Montura TR90 9784 · 55-18-138)" }
  ]
}
No inventes datos. Usa □ o el carácter que veas tal cual, pero en "medidas" normalízalo con guiones (55-18-138). Si no logras leer un código con seguridad, omítelo. Si no hay ningún código legible, devuelve "items": [].`;

const USER_TEXT = "Lee el código impreso en la(s) montura(s) de estas fotos y devuelve el JSON. Responde únicamente con el objeto JSON.";

const parseDataUrl = (s) => {
  const m = typeof s === "string" && s.match(/^data:(image\/[a-zA-Z+]+);base64,(.+)$/);
  return m ? { media_type: m[1], data: m[2] } : null;
};

export default async function handler(req, res) {
  if (req.method !== "POST") { res.status(405).json({ error: "method_not_allowed" }); return; }
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    res.status(503).json({ error: "not_configured", message: "El escáner aún no está activado: falta la clave de Anthropic en el servidor." });
    return;
  }
  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : (req.body || {});
    const rawImages = Array.isArray(body.images) ? body.images : (body.image ? [body.image] : []);
    const images = rawImages.map(parseDataUrl).filter(Boolean).slice(0, 6);
    if (!images.length) { res.status(400).json({ error: "bad_image" }); return; }

    const client = new Anthropic({ apiKey });
    const model = process.env.SCAN_MODEL || "claude-haiku-4-5";

    const content = [
      ...images.map((img) => ({ type: "image", source: { type: "base64", media_type: img.media_type, data: img.data } })),
      { type: "text", text: USER_TEXT },
    ];

    const response = await client.messages.create({
      model, max_tokens: 2048, system: SYSTEM,
      messages: [{ role: "user", content }],
    });

    if (response.stop_reason === "refusal") {
      res.status(422).json({ error: "refusal", message: "La imagen no se pudo procesar." });
      return;
    }

    const raw = response.content.filter((b) => b.type === "text").map((b) => b.text).join("").trim();
    const start = raw.indexOf("{"), end = raw.lastIndexOf("}");
    let parsed = null;
    if (start !== -1 && end !== -1) { try { parsed = JSON.parse(raw.slice(start, end + 1)); } catch {} }
    if (!parsed || !Array.isArray(parsed.items)) { res.status(502).json({ error: "parse_failed", raw }); return; }

    const items = parsed.items
      .map((it) => ({
        codigo:  String(it.codigo ?? "").trim(),
        modelo:  String(it.modelo ?? "").trim(),
        medidas: String(it.medidas ?? "").trim(),
        color:   String(it.color ?? "").trim(),
        name:    String(it.name ?? "").trim(),
      }))
      .filter((it) => it.codigo || it.name);

    res.status(200).json({ ok: true, data: { items }, model, pages: images.length });
  } catch (e) {
    const status = e?.status || 500;
    res.status(status >= 400 && status < 600 ? status : 500).json({ error: "server_error", message: String(e?.message || e) });
  }
}

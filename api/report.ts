// Vercel-Funktion: macht aus Stichpunkten einen Berichtsheft-Text (Claude).
// Braucht in Vercel die Umgebungsvariable ANTHROPIC_API_KEY (geheim, nie im Code).
import Anthropic from '@anthropic-ai/sdk';
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || 'https://koofpwxduumcndfgrtve.supabase.co';
const SUPABASE_KEY = process.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_SiFwT1bxzHWhhd56rqqalA_VccoHfze';
const MODEL = process.env.AI_MODEL || 'claude-haiku-5-5'; // Simons Wahl 11.12.: günstig

const SYSTEM = `Du schreibst Tagesberichte für das Berichtsheft (Ausbildungsnachweis) von Auszubildenden in Deutschland.
Regeln:
- Schreibe in der Ich-Form, im Perfekt, sachlich und gut lesbar, so wie ein ordentlicher Azubi schreibt.
- Verwende NUR die Tätigkeiten aus den Stichpunkten. Erfinde keine Arbeiten, Maschinen, Orte, Zahlen oder Personen dazu.
- Korrigiere Rechtschreibung und Fachbegriffe (z. B. "Rüttler" -> "Rüttelplatte" nur wenn eindeutig), verbinde die Punkte zu flüssigen Sätzen.
- Länge: etwa ein Satz pro Stichpunkt, höchstens 120 Wörter. Keine Überschrift, keine Aufzählung, kein Datum, keine Grußformel.
- Bei Berufsschule: Lernfelder und Fächer als Unterrichtsinhalte formulieren.
- Gib nur den fertigen Berichtstext zurück.`;

interface Body { bullets?: string[]; dayName?: string; place?: string; beruf?: string }

export async function POST(req: Request): Promise<Response> {
  if (!process.env.ANTHROPIC_API_KEY) return json({ error: 'KI ist noch nicht eingerichtet.' }, 503);

  // Nur angemeldete EasyHeft-Nutzer dürfen die KI benutzen
  const token = (req.headers.get('authorization') || '').replace(/^Bearer /, '');
  if (!token) return json({ error: 'Nicht angemeldet.' }, 401);
  const sb = createClient(SUPABASE_URL, SUPABASE_KEY);
  const { data: auth } = await sb.auth.getUser(token);
  if (!auth?.user) return json({ error: 'Nicht angemeldet.' }, 401);

  const body = (await req.json().catch(() => ({}))) as Body;
  const bullets = (body.bullets || []).map((b) => String(b).trim()).filter(Boolean).slice(0, 20);
  if (!bullets.length) return json({ error: 'Keine Stichpunkte.' }, 400);

  const prompt = `Beruf: ${body.beruf || 'Auszubildende/r im Bau'}
Tag: ${body.dayName || ''}
Ort: ${body.place || 'Betrieb'}
Stichpunkte:
${bullets.map((b) => '- ' + b.slice(0, 300)).join('\n')}`;

  const client = new Anthropic();
  try {
    const params = {
      model: MODEL,
      max_tokens: 4000,
      system: SYSTEM,
      output_config: { effort: 'low' as const },
      messages: [{ role: 'user' as const, content: prompt }],
    };
    const res = MODEL.startsWith('claude-opus')
      ? await client.beta.messages.create({ ...params, betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' })
      : await client.messages.create(params);
    if (res.stop_reason === 'refusal') return json({ error: 'Die KI konnte diesen Text nicht schreiben.' }, 422);
    const text = res.content.map((b) => (b.type === 'text' ? b.text : '')).join('').trim();
    return json({ text });
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return json({ error: 'Gerade zu viele Anfragen. Bitte gleich nochmal.' }, 429);
    if (e instanceof Anthropic.AuthenticationError) return json({ error: 'KI-Schlüssel ungültig.' }, 503);
    if (e instanceof Anthropic.APIError) return json({ error: 'KI-Fehler (' + e.status + ').' }, 502);
    return json({ error: 'KI nicht erreichbar.' }, 502);
  }
}

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json' } });
}

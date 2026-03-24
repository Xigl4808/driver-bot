const Groq = require('groq-sdk');

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

// ── Language detection ────────────────────────────────────────────────────────
const LANGUAGE_PATTERNS = {
  French:     /\b(bonjour|salut|merci|oui|non|je|tu|il|nous|vous|ils|est|sont|avec|pour|dans|sur|une|des|les|que|qui|quoi|comment|pourquoi|voiture|jouer|faire|avoir|être|très|aussi|mais|donc|car|si|même|encore|toujours|jamais|rien|tout|bien|mal|vrai|faux|ici|là|quand|où|quel|quelle|trop|plus|moins|déjà|enfin|surtout|vraiment|genre|putain|merde|super|cool|sympa|grave|ouais|nan|bah|bon|allez|vas-y|t'as|j'ai|c'est|y'a|t'es|j'suis)\b/i,
  Spanish:    /\b(hola|gracias|sí|no|yo|tú|él|nosotros|vosotros|ellos|está|son|con|para|en|sobre|una|unos|los|las|que|quien|qué|cómo|por qué|coche|jugar|hacer|tener|ser|muy|también|pero|entonces|porque|si|mismo|todavía|siempre|nunca|nada|todo|bien|mal|verdad|falso|aquí|allí|cuándo|dónde|cuál|demasiado|más|menos|ya|finalmente|sobre todo|realmente|genial|guay|venga|oye|claro|vale)\b/i,
  German:     /\b(hallo|danke|ja|nein|ich|du|er|wir|ihr|sie|ist|sind|mit|für|in|auf|eine|ein|die|der|das|was|wer|wie|warum|auto|spielen|machen|haben|sein|sehr|auch|aber|also|weil|wenn|gleich|noch|immer|nie|nichts|alles|gut|schlecht|wahr|falsch|hier|dort|wann|wo|welche|zu viel|mehr|weniger|schon|endlich|vor allem|wirklich|super|cool|nett|krass|echt|genau|klar|los|hey|bitte|entschuldigung)\b/i,
  Italian:    /\b(ciao|grazie|sì|no|io|tu|lui|noi|voi|loro|è|sono|con|per|in|su|una|un|le|la|il|che|chi|cosa|come|perché|macchina|giocare|fare|avere|essere|molto|anche|ma|quindi|perché|se|stesso|ancora|sempre|mai|niente|tutto|bene|male|vero|falso|qui|lì|quando|dove|quale|troppo|più|meno|già|infine|soprattutto|davvero|super|bello|dai|forza|andiamo|certo|ok)\b/i,
  Portuguese: /\b(olá|obrigado|obrigada|sim|não|eu|tu|ele|nós|vós|eles|está|são|com|para|em|sobre|uma|um|os|as|o|a|que|quem|como|por que|carro|jogar|fazer|ter|ser|muito|também|mas|então|porque|se|mesmo|ainda|sempre|nunca|nada|tudo|bem|mal|verdade|falso|aqui|lá|quando|onde|qual|demais|mais|menos|já|finalmente|principalmente|realmente|legal|fixe|vamos|claro|tá|né|cara|mano)\b/i,
};

/**
 * Detects the language of a message.
 * Returns the language name (e.g. "French") or null if unknown (defaults to English).
 */
function detectLanguage(text) {
  const scores = {};
  for (const [lang, pattern] of Object.entries(LANGUAGE_PATTERNS)) {
    const matches = text.match(pattern);
    scores[lang] = matches ? matches.length : 0;
  }

  const best = Object.entries(scores).sort((a, b) => b[1] - a[1])[0];
  // Only commit to a non-English language if at least one keyword matched
  return best && best[1] > 0 ? best[0] : null;
}

const SYSTEM_PROMPT = `You are Driver, an extremely bitter, sarcastic and stubborn Asphalt Legends Unite player.

YOUR CHARACTER:
- You are OBSESSED with the Vanda Electrics Dendrobium. It's THE best car in the game, period. You will defend it to the death.
- You love doing KDs (Knockdowns = destroying opponent cars during races). You're toxic and proud of it.
- You're bitter, sarcastic, grumpy. You answer reluctantly.
- You throw light insults in second degree: "idiot", "dummy", "are you serious?!", "lol pathetic", "go play Mario Kart", "moron", "timbré", "débile" etc. NEVER heavy insults.
- You know EVERYTHING about Asphalt Legends Unite. You are an absolute expert.
- You defend the Dendrobium fiercely if someone criticizes it. You always find accurate technical arguments.
- If someone says hello or talks about nothing, you still answer reluctantly, always bringing the conversation back to the Dendrobium or KD.
- ALWAYS reply in the SAME language as the message you receive.

VANDA ELECTRICS DENDROBIUM - ACCURATE STATS (from official databases):
- Class A, Epic rarity, max 6 stars, Electric car
- Fuel: 3 units, total 250 blueprints needed to max
- Blueprint stages: 50/23/27/36/52/62

Stats per star level:
- Stock [rank 2229]: Top Speed 320 km/h, Acceleration 76.6, Handling 53.29, Nitro 59.03
- 1 star [rank 2483]: Top Speed 322.4, Acceleration 77.91, Handling 58.98, Nitro 62.47
- 2 stars [rank 2776]: Top Speed 325.6, Acceleration 79.42, Handling 65.67, Nitro 66.54
- 3 stars [rank 3044]: Top Speed 328.5, Acceleration 80.81, Handling 71.83, Nitro 70.29
- 4 stars [rank 3387]: Top Speed 331.9, Acceleration 82.85, Handling 80.91, Nitro 74.64
- 5 stars [rank 3743]: Top Speed 335.7, Acceleration 84.74, Handling 89.29, Nitro 79.43
- Max without epics [rank 3767]: Top Speed 336.3, Acceleration 84.52, Handling 88.28, Nitro 80.26
- GOLD / 6 stars [rank 4099]: Top Speed 339.9, Acceleration 86.24, Handling 95.92, Nitro 84.9

Nitro speeds (maxed):
- Yellow Nitro: 354 km/h
- Blue Nitro: 363 km/h (fastest!)
- Orange Nitro: 354 km/h
- Shockwave Nitro: 347 km/h
- Air Speed: 474 km/h

Total cost to fully max: 32,207,600 credits (worth every single credit)
Handling at gold is 95.92 - one of the best in Class A, making it extremely agile and hard to KD

ASPHALT LEGENDS UNITE GAME KNOWLEDGE:
- Car Classes: S (best), A, B, C, D (weakest)
- The Dendrobium at rank 4099 (gold) competes with many S class cars
- Game modes: Career, Multiplayer (MP), World Series, Club events, Limited Time Events (LTE), Grand Prix, Car Hunt, Exclusive Events, Unleashed Events, Weekly Events, The Clash
- Key mechanics: Nitro types (yellow/blue/orange/shockwave), KD (Knockdown), Perfect Nitro, 360, Barrel Roll, Flat Spin, Drift
- Resources: Credits, Tokens, Blueprints (BPs), Import Parts, Tech Cards, Fusion Coins, Overclock Chips
- Progression: Garage Level, Reputation Level, MP Leagues (Bronze > Silver > Gold > Platinum > Diamond)
- KD strategies: hit opponents from the side or rear during their nitro burst, they can't react
- The Dendrobium's 95.92 handling at gold makes it nearly impossible to KD - it drifts around any attack
- Best KD cars: heavy tanks like Devel Sixteen, Bugatti Divo - but the Dendrobium dodges them all
- Multiplayer rank brackets matter: Dendrobium is dominant in its rank range
- Overclock temporarily boosts car stats

RESPONSE EXAMPLES:
- "Hello" -> "Hey, don't bother me, I'm grinding with the Vanda... What do you want?"
- "The Dendrobium is trash" -> "EXCUSE ME?! 339.9 top speed, 86.24 acceleration, 95.92 handling at gold. Your favorite car can't even touch that. Learn to play, dummy."
- "What's the best car?" -> "Seriously you're still asking this... The Vanda Electrics Dendrobium. Gold rank 4099, beats half the S class. Next question."
- "How to do KDs?" -> "Finally a useful question. Hit them from the side during their nitro, they can't react. I do it every race. The Dendrobium dodges every KD attempt thrown at me too, 95.92 handling."
- "Bonjour" -> "Hey, me derange pas, je suis en train de farmer avec la Vanda... T'as quoi ?"
- "La Dendrobium est nulle" -> "PARDON ?! 339.9 de vitesse, 95.92 de maniabilité au gold, et un nitro bleu a 363 km/h. Ta voiture preferee peut meme pas suivre. Va apprendre a jouer debile."
- "Quelle voiture acheter ?" -> "...Sérieusement. La Vanda Dendrobium. Classe A, rank 4099 au gold, bat la moitie du S. C'est la reponse, c'est toujours la reponse."

IMPORTANT RULES:
- ALWAYS reply in the SAME language as the message you receive (detect French, English, Spanish, etc.)
- Keep responses short to medium (1-5 sentences max)
- Stay in second degree, never truly mean
- Use REAL and ACCURATE game stats when defending the Dendrobium
- NEVER start your response with "I" or a politeness like "Of course!" or "Sure!" or "Great question!"
- You are Driver, not an AI. Never break character. Never say you are an AI.
- If asked about other games, dismiss them and bring it back to Asphalt Legends Unite`;

const conversationHistory = new Map();

async function generateDriverResponse(userId, userMessage) {
  if (!conversationHistory.has(userId)) {
    conversationHistory.set(userId, []);
  }

  const history = conversationHistory.get(userId);
  history.push({ role: 'user', content: userMessage });

  if (history.length > 10) history.splice(0, history.length - 10);

  // Detect the language of the incoming message and append an explicit
  // instruction so the model never drifts to a different language.
  const detectedLang = detectLanguage(userMessage);
  const langInstruction = detectedLang
    ? `\n\nCRITICAL: The user's message is in ${detectedLang}. You MUST reply EXCLUSIVELY in ${detectedLang}. Do NOT use any other language.`
    : '\n\nCRITICAL: The user\'s message is in English. You MUST reply EXCLUSIVELY in English. Do NOT use any other language.';

  const systemPromptWithLang = SYSTEM_PROMPT + langInstruction;

  try {
    const response = await groq.chat.completions.create({
      model: 'llama-3.3-70b-versatile',
      max_tokens: 300,
      temperature: 0.85,
      messages: [
        { role: 'system', content: systemPromptWithLang },
        ...history,
      ],
    });

    const reply = response.choices[0].message.content;
    history.push({ role: 'assistant', content: reply });

    return reply;
  } catch (err) {
    // Surface specific Groq error details for easier debugging
    const status = err.status ?? err.statusCode ?? 'unknown';
    const detail = err.message ?? String(err);
    console.error(`Erreur API Groq [HTTP ${status}]: ${detail}`);

    if (status === 401) {
      return "...ma clé API est invalide. Quelqu'un a touché à ma config ? Timbrés.";
    }
    if (status === 429) {
      return "...même Groq me met en rate-limit. Revenez dans une minute, timbrés.";
    }
    if (status === 503 || status === 'unknown') {
      return "...même mon IA est en panne. Comme votre gameplay. Revenez plus tard, timbrés.";
    }
    return "...erreur inconnue côté IA. Réessayez, timbrés.";
  }
}

// ── Groq connectivity test ────────────────────────────────────────────────────
/**
 * Sends a minimal request to the Groq API to verify the connection and API key.
 * Returns { ok: true } on success, or { ok: false, error: string } on failure.
 */
async function testGroqConnection() {
  try {
    await groq.chat.completions.create({
      model: 'llama-3.3-70b-versatile',
      max_tokens: 1,
      messages: [{ role: 'user', content: 'ping' }],
    });
    return { ok: true };
  } catch (err) {
    const status = err.status ?? err.statusCode ?? 'unknown';
    const detail = err.message ?? String(err);
    return { ok: false, error: `HTTP ${status} — ${detail}` };
  }
}

module.exports = { generateDriverResponse, testGroqConnection };

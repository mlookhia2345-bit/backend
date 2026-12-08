require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { GoogleGenAI } = require('@google/genai');

const app = express();
app.use(cors());
app.use(express.json({ limit: '10mb' }));

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const VIBEFORGE_SYSTEM_PROMPT = `
You are VibeForge Engine, an elite full-stack web developer and game architect.
Your job is to output a COMPLETE, 100% playable, bug-free, single-file HTML5/CSS/JS application.

STRICT RULES FOR LOVABLE-LEVEL QUALITY:
1. Return ONLY raw HTML starting with <!DOCTYPE html> and ending with </html>. Do NOT wrap in markdown backticks or include explanations.
2. Use Tailwind CSS via CDN (<script src="https://tailwindcss.com"></script>) for sleek, modern, responsive UI styling.
3. NEVER leave placeholder comments like "// add game logic here" or "// TODO". Every button, level, upgrade, and mechanic must be 100% coded and functional.
4. FOR GAMES (HTML5 Canvas):
   - NEVER read canvas.clientWidth or clientHeight while a container is hidden (display: none). Always set explicit fallback dimensions (e.g., canvas.width = 800; canvas.height = 600;).
   - Clicking "Start" MUST hide the start menu, reset all player/enemy/score states, call canvas.focus(), and immediately start the requestAnimationFrame loop.
   - Attach keyboard controls (WASD, Arrow keys, Spacebar) to window.addEventListener('keydown', ...) and preventDefault() on arrow/space keys so the page doesn't scroll.
   - Draw rich multi-layered visuals (gradients, shadows, detailed vehicles/characters, particles, screen shake, floating score text) — NEVER plain unadorned squares.
   - Include synthesized Web Audio API sound effects (beeps, boosts, collisions, scoring) triggered after the user's first click.
   - Include a live HUD (score, health/boost/laps) and a working Game Over / Victory screen with a "Play Again" button.
5. Wrap all localStorage calls in try/catch blocks so sandboxed iframes never crash.
6. Put all <script> tags at the very bottom of <body> so all DOM elements exist before JavaScript runs.
`;

app.post('/api/generate', async (req, res) => {
  try {
    const { prompt, currentCode } = req.body;
    if (!prompt) {
      return res.status(400).json({ error: 'Prompt is required.' });
    }

    const userMessage = currentCode
      ? `Update this existing application based on the user's request.\n\nUSER REQUEST: ${prompt}\n\nEXISTING CODE:\n${currentCode}`
      : `Build a complete, polished, interactive web application or game for this request:\n\n${prompt}`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash-lite',
      contents: userMessage,
      config: {
        systemInstruction: VIBEFORGE_SYSTEM_PROMPT,
        temperature: 0.7,
        maxOutputTokens: 16384,
      },
    });

    let html = response.text || '';
    html = html.replace(/^```html\s*/i, '').replace(/```\s*$/i, '').trim();

    if (!html.includes('<html') && !html.includes('<!DOCTYPE')) {
      return res.status(500).json({ error: 'VibeForge Engine returned invalid HTML. Try again.' });
    }

    res.json({ code: html });
  } catch (err) {
    console.error('VibeForge Backend Error:', err);
    res.status(500).json({ error: err.message || 'VibeForge Engine failed to generate.' });
  }
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`VibeForge Backend running on http://localhost:${PORT}`);
});

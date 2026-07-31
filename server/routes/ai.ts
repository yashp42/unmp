import { Router, Request, Response } from 'express';
import { GoogleGenAI } from '@google/genai';
import { aiRateLimiter } from '../middleware/rateLimiter.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

let aiClient: GoogleGenAI | null = null;
function getAI(): GoogleGenAI | null {
  if (!aiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (key) {
      aiClient = new GoogleGenAI({ apiKey: key });
    }
  }
  return aiClient;
}

router.use(aiRateLimiter);

// POST /api/ai/generate-lore
router.post('/generate-lore', requireAuth, async (req: Request, res: Response) => {
  const { title, artist, album, prompt } = req.body;
  if (!prompt) return res.status(400).json({ error: 'Prompt is required' });

  const ai = getAI();
  if (!ai) {
    return res.status(503).json({
      error: 'AI service unavailable',
      fallback: `Archival entry draft for "${title || 'Untitled'}" by ${artist || 'Unknown Artist'}: ${prompt}. Recorded in underground audio log archives.`
    });
  }

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-flash-latest',
      contents: `You are an music archivist and secret music historian for an underground discography project called Unmapped.
Generate a rich, mysterious lore entry with historical context, sonic analysis, and fan mythos based on the following input:
Artist: ${artist || 'Unknown'}
Album/Track: ${album || title || 'Unknown'}
Prompt: ${prompt}

Format with subheadings, dark atmospheric tone, and subtle discography references.`
    });

    res.json({ result: response.text });
  } catch (err) {
    console.error('[GEMINI LORE ERROR]', err);
    res.status(500).json({ error: 'Failed to generate lore entry via AI' });
  }
});

// POST /api/ai/analyze-theory
router.post('/analyze-theory', requireAuth, async (req: Request, res: Response) => {
  const { theoryContent, trackTitle } = req.body;
  if (!theoryContent) return res.status(400).json({ error: 'Theory content is required' });

  const ai = getAI();
  if (!ai) {
    return res.status(503).json({
      error: 'AI service unavailable',
      fallback: {
        plausibilityScore: 78,
        verdict: 'Plausible Connections',
        analysis: 'The evidence presented aligns with known release anomalies.'
      }
    });
  }

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-flash-latest',
      contents: `You are a forensic musicologist evaluating community fan theories.
Analyze this fan theory regarding track/album "${trackTitle || 'Unmapped Item'}":
Theory: "${theoryContent}"

Respond in JSON format with keys:
"plausibilityScore" (number 0-100),
"verdict" (short string),
"analysis" (3-4 sentences),
"suggestedEvidence" (array of strings).`
    });

    const text = response.text || '';
    const cleanJson = text.replace(/```json/g, '').replace(/```/g, '').trim();
    const parsed = JSON.parse(cleanJson);

    res.json(parsed);
  } catch (err) {
    console.error('[GEMINI THEORY ERROR]', err);
    res.status(500).json({ error: 'Failed to analyze theory via AI' });
  }
});

// POST /api/ai/deep-lore
router.post('/deep-lore', async (req: Request, res: Response) => {
  const { topic, context } = req.body;
  if (!topic) return res.status(400).json({ error: 'Topic is required' });

  const ai = getAI();
  if (!ai) {
    return res.json({
      title: `Deep Analysis: ${topic}`,
      summary: `Historical context and forensic musicology analysis for ${topic}.`,
      analysis: `Archival records suggest profound connections around ${topic}. Context: ${context || 'N/A'}`
    });
  }

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-flash-latest',
      contents: `Provide deep forensic musicology analysis for topic: "${topic}". Context: ${context || ''}`
    });
    res.json({
      title: `Deep Analysis: ${topic}`,
      summary: response.text ? response.text.slice(0, 150) + '...' : '',
      analysis: response.text
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to generate deep lore' });
  }
});

// POST /api/ai/vibe-generator
router.post('/vibe-generator', async (req: Request, res: Response) => {
  const { mood_description } = req.body;
  res.json({
    id: `vibe-${Date.now()}`,
    name: mood_description || 'Late-Night Solitude',
    description: `A curated sonic atmosphere derived from: ${mood_description || 'Analogue warmth'}`,
    color: '#8B5CF6',
    tracks: []
  });
});

export default router;

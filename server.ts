import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

interface GeneratedWorkoutResponse {
  title: string;
  durationMin: number;
  caloriesBurned: number;
  warmupCue: string;
  notes: string;
  exercises: {
    name: string;
    muscleGroup: string;
    sets: number;
    reps: number;
    weight: number;
  }[];
}

function clamp(n: unknown, min: number, max: number, fallback: number): number {
  const num = Number(n);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, num));
}

function sanitizeWorkoutResponse(
  raw: unknown,
  fallbackDuration: number,
  isPt: boolean,
): GeneratedWorkoutResponse {
  const obj = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const rawExercises = Array.isArray(obj.exercises) ? obj.exercises : [];

  const defaultExName = isPt ? 'Exercício' : 'Exercise';
  const defaultMuscle = isPt ? 'Corpo inteiro' : 'Full Body';
  const defaultTitle = isPt ? 'Treino Personalizado com IA' : 'Custom AI Workout';

  const exercises = rawExercises
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .slice(0, 14)
    .map((ex) => ({
      name: String(ex.name || defaultExName).trim().slice(0, 80) || defaultExName,
      muscleGroup: String(ex.muscleGroup || defaultMuscle).trim().slice(0, 40) || defaultMuscle,
      sets: Math.round(clamp(ex.sets, 1, 12, 3)),
      reps: Math.round(clamp(ex.reps, 1, 100, 10)),
      weight: Number(clamp(ex.weight, 0, 500, 0).toFixed(1)),
    }));

  if (exercises.length === 0) {
    throw new Error(
      isPt
        ? 'A resposta da IA não incluiu exercícios estruturados. Tente novamente.'
        : 'The AI response did not include any structured exercises. Please try again.',
    );
  }

  return {
    title: String(obj.title || defaultTitle).trim().slice(0, 160),
    durationMin: Math.round(clamp(obj.durationMin, 10, 180, fallbackDuration)),
    caloriesBurned: Math.round(clamp(obj.caloriesBurned, 40, 2000, Math.round(fallbackDuration * 6.5))),
    warmupCue: String(obj.warmupCue || '').trim().slice(0, 300),
    notes: String(obj.notes || '').trim().slice(0, 1200),
    exercises,
  };
}

const WORKOUT_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    title: {
      type: 'string',
      description: 'Concise, motivating workout session title.',
    },
    durationMin: {
      type: 'integer',
      description: 'Estimated total session duration in minutes matching the user target.',
    },
    caloriesBurned: {
      type: 'integer',
      description: 'Realistic estimated active calories burned for the session.',
    },
    warmupCue: {
      type: 'string',
      description: 'Brief 1-sentence dynamic warmup recommendation before starting.',
    },
    notes: {
      type: 'string',
      description: 'Practical coaching cues: tempo, RPE target, and rest intervals (2-3 sentences max).',
    },
    exercises: {
      type: 'array',
      description: 'Ordered list of 4 to 8 exercises tailored to the user request.',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string', description: 'Clear exercise name.' },
          muscleGroup: { type: 'string', description: 'Primary muscle group targeted.' },
          sets: { type: 'integer', description: 'Number of working sets (1 to 8).' },
          reps: { type: 'integer', description: 'Target reps per set (use seconds count for holds like planks).' },
          weight: {
            type: 'number',
            description: 'Suggested realistic starting working load in the requested unit (0 for bodyweight).',
          },
        },
        required: ['name', 'muscleGroup', 'sets', 'reps', 'weight'],
      },
    },
  },
  required: ['title', 'durationMin', 'caloriesBurned', 'warmupCue', 'notes', 'exercises'],
} as const;

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  app.use(express.json({ limit: '64kb' }));

  const ALLOWED_CAPACITOR_ORIGINS = new Set([
    'https://localhost',
    'http://localhost',
    'capacitor://localhost',
  ]);

  app.use('/api', (req, res, next) => {
    const origin = req.headers.origin;
    if (origin && ALLOWED_CAPACITOR_ORIGINS.has(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      if (req.method === 'OPTIONS') {
        res.status(204).end();
        return;
      }
    }
    next();
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/workouts/generate', async (req, res) => {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const isPt = body.language !== 'en';
    const goalPrompt = String(body.prompt ?? '').trim().slice(0, 500);
    if (goalPrompt.length < 3) {
      res.status(400).json({
        error: isPt
          ? 'Descreva o que você quer treinar agora (pelo menos 3 caracteres).'
          : 'Describe what you want to train right now (at least 3 characters).',
      });
      return;
    }

    const durationMin = Math.round(clamp(body.durationMin, 15, 120, 45));
    const equipment = String(body.equipment ?? 'Full Gym').trim().slice(0, 80) || 'Full Gym';
    const intensity = String(body.intensity ?? 'Moderate').trim().slice(0, 40) || 'Moderate';
    const weightUnit = body.weightUnit === 'lb' ? 'lb' : 'kg';
    const recentTitles = Array.isArray(body.recentWorkoutTitles)
      ? body.recentWorkoutTitles
          .map((t) => String(t).trim().slice(0, 80))
          .filter(Boolean)
          .slice(0, 5)
      : [];

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: isPt
          ? 'A chave da API Gemini não está configurada no servidor. Adicione GEMINI_API_KEY em Settings > Secrets para ativar treinos personalizados com IA.'
          : 'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets to enable custom AI workouts.',
      });
      return;
    }

    const languageDirective = isPt
      ? 'Output language: Brazilian Portuguese (Português do Brasil). Write title, warmupCue, notes, every exercise name (using natural Brazilian gym terminology like "Supino inclinado com halteres", "Elevação lateral", "Agachamento livre"), and every muscleGroup strictly in natural Brazilian Portuguese.'
      : 'Output language: English. Write title, warmupCue, notes, exercise names, and muscleGroup strictly in natural English.';

    const userPrompt = [
      languageDirective,
      `Training focus right now: ${goalPrompt}`,
      `Target duration: ${durationMin} minutes`,
      `Available equipment: ${equipment}`,
      `Intensity level: ${intensity}`,
      `Preferred weight unit: ${weightUnit}`,
      recentTitles.length > 0
        ? `Recent sessions logged by this user (avoid unnecessary repetition unless requested): ${recentTitles.join(', ')}`
        : '',
    ]
      .filter(Boolean)
      .join('\n');

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction: isPt
          ? 'Você é um treinador experiente de musculação e condicionamento físico no Brasil. Monte treinos seguros, equilibrados e práticos para uma única sessão, adaptados ao pedido, equipamentos disponíveis e tempo informado. Escreva TODOS os campos de texto (title, warmupCue, notes, name e muscleGroup) em português do Brasil natural, usando nomes de exercícios comuns em academias brasileiras. Use cargas realistas na unidade pedida (0 para peso corporal) e retorne estritamente JSON válido conforme o esquema.'
          : 'You are an experienced strength and conditioning coach. Design safe, balanced, practical single-session workouts tailored strictly to the user request, available equipment, and time budget. Keep exercise names clean and standard, use realistic loads in the requested unit (0 for bodyweight), and return strictly valid JSON matching the schema.',
        input: userPrompt,
        store: false,
        generation_config: {
          thinking_level: 'low',
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: WORKOUT_RESPONSE_SCHEMA,
        },
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({
          error: isPt
            ? 'O coach de IA retornou uma resposta vazia. Tente gerar novamente.'
            : 'The AI coach returned an empty response. Please try generating again.',
        });
        return;
      }

      const parsed = JSON.parse(rawText);
      const workout = sanitizeWorkoutResponse(parsed, durationMin, isPt);
      res.json({ workout });
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      console.error('AI workout generation failed:', msg);

      if (msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED') || msg.includes('403')) {
        res.status(502).json({
          error: isPt
            ? 'A chave da API Gemini foi rejeitada. Verifique GEMINI_API_KEY em Settings > Secrets.'
            : 'Gemini API key was rejected. Please verify GEMINI_API_KEY in Settings > Secrets.',
        });
        return;
      }
      if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429')) {
        res.status(429).json({
          error: isPt
            ? 'Limite de requisições da API Gemini atingido. Aguarde um momento e tente novamente.'
            : 'Gemini API rate limit reached. Please wait a moment and try again.',
        });
        return;
      }
      res.status(502).json({
        error: isPt
          ? 'Não foi possível gerar o treino personalizado agora. Tente novamente.'
          : 'Unable to generate custom workout right now. Please try again.',
      });
    }
  });

  if (!IS_PROD) {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: {
          server: httpServer,
        },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Cadence server running on http://0.0.0.0:${PORT}`);
  });
}

void startServer();

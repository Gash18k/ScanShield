import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { createServer as createViteServer } from 'vite';
import {
  extractMessageSignals,
  inspectUrlStructure,
  normalizeRiskScore,
  validateScanInput,
  verdictFromScore,
} from './src/utils/scamHeuristics';
import {
  ALLOWED_IMAGE_MIME_TYPES,
  formatFileSize,
  stripDataUrlPrefix,
} from './src/utils/mediaValidation';
import {
  createAuthStore,
  verifySessionToken,
  type PublicAuthUser,
} from './src/server/authStore';
import type { MessageContext, RiskVerdict, ScanReport } from './src/types/scam';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const ANALYSIS_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    verdict: {
      type: Type.STRING,
      description: 'Must be exactly one of: "Safe", "Suspicious", or "High Risk".',
    },
    riskScore: {
      type: Type.INTEGER,
      description: 'Integer risk score from 0 (lowest risk) to 100 (highest risk).',
    },
    scamCategory: {
      type: Type.STRING,
      description:
        'Short plain-English category such as "Bank / KYC Phishing", "Courier Fee Scam", "Fake Job Offer", "Digital Arrest Impersonation", or "Legitimate Notice".',
    },
    summary: {
      type: Type.STRING,
      description:
        '1 to 2 simple, clear sentences in plain English explaining why this is safe, suspicious, or high risk for elderly users, students, and everyday readers.',
    },
    warningSigns: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description:
        'Up to 5 concise, specific warning signs observed in the message or URL. Empty array if genuinely safe.',
    },
    recommendedActions: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description:
        '2 to 4 clear, actionable next steps in plain English telling the user exactly what to do or avoid.',
    },
    scamShieldAdvice: {
      type: Type.STRING,
      description:
        'One crisp practical takeaway sentence (e.g. "Treat this message as suspicious until independently verified via your bank app.").',
    },
  },
  required: [
    'verdict',
    'riskScore',
    'scamCategory',
    'summary',
    'warningSigns',
    'recommendedActions',
    'scamShieldAdvice',
  ],
};

function sanitizeVerdict(raw: unknown, score: number): RiskVerdict {
  if (raw === 'Safe' || raw === 'Suspicious' || raw === 'High Risk') {
    return raw;
  }
  return verdictFromScore(score);
}

function mapGeminiError(err: unknown): { status: number; message: string } {
  const errObj = err as { status?: number; message?: string };
  const msg = errObj?.message ?? 'Unable to complete AI analysis right now.';
  if (errObj?.status === 403 || /PERMISSION_DENIED|API_KEY_INVALID/i.test(msg)) {
    return {
      status: 403,
      message:
        'Gemini API key was rejected or is missing permissions. Please verify your API key in Settings > Secrets.',
    };
  }
  if (errObj?.status === 429 || /RESOURCE_EXHAUSTED/i.test(msg)) {
    return {
      status: 429,
      message: 'AI analysis quota is temporarily reached. Please wait a moment and try again.',
    };
  }
  return {
    status: 502,
    message: `AI analysis service returned an error: ${msg}`,
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));
  const authStore = createAuthStore();

  type AuthenticatedRequest = express.Request & { authUser?: PublicAuthUser };

  const requireCustomAuth: express.RequestHandler = (
    req: AuthenticatedRequest,
    res,
    next,
  ) => {
    const authHeader = req.headers.authorization || '';
    const match = /^Bearer\s+(.+)$/i.exec(authHeader.trim());
    if (!match) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    const verified = verifySessionToken(match[1]);
    if (!verified) {
      return res.status(401).json({ error: 'Your session expired. Please sign in again.' });
    }
    req.authUser = verified;
    return next();
  };

  app.get('/api/health', (_req, res) => {
    const hasKey = Boolean(
      process.env.GEMINI_API_KEY?.trim() &&
        process.env.GEMINI_API_KEY.trim() !== 'MY_GEMINI_API_KEY',
    );
    res.json({ ok: true, aiConfigured: hasKey });
  });

  app.post('/api/auth/register', (req, res) => {
    const identifier = typeof req.body?.identifier === 'string' ? req.body.identifier : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const displayName = typeof req.body?.displayName === 'string' ? req.body.displayName : '';

    const result = authStore.registerUser({ identifier, password, displayName });
    if (!result.ok) {
      return res.status(result.status).json({ error: result.error });
    }
    return res.status(201).json({ token: result.token, user: result.user });
  });

  app.post('/api/auth/login', (req, res) => {
    const identifier = typeof req.body?.identifier === 'string' ? req.body.identifier : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    const result = authStore.loginUser({ identifier, password });
    if (!result.ok) {
      return res.status(result.status).json({ error: result.error });
    }
    return res.json({ token: result.token, user: result.user });
  });

  app.get('/api/user/scans', requireCustomAuth, (req: AuthenticatedRequest, res) => {
    const uid = req.authUser!.uid;
    return res.json({ scans: authStore.listScans(uid) });
  });

  app.post('/api/user/scans', requireCustomAuth, (req: AuthenticatedRequest, res) => {
    const uid = req.authUser!.uid;
    const body = req.body as Partial<ScanReport> | undefined;
    if (!body || typeof body !== 'object' || typeof body.input !== 'string') {
      return res.status(400).json({ error: 'Invalid scan payload.' });
    }
    const saved = authStore.saveScan(uid, body as ScanReport);
    return res.status(201).json({ scan: saved });
  });

  app.delete('/api/user/scans/:scanId', requireCustomAuth, (req: AuthenticatedRequest, res) => {
    const uid = req.authUser!.uid;
    const scanId = typeof req.params.scanId === 'string' ? req.params.scanId : '';
    if (!scanId || scanId.length > 128) {
      return res.status(400).json({ error: 'Invalid scan identifier.' });
    }
    authStore.deleteScan(uid, scanId);
    return res.json({ ok: true });
  });

  app.delete('/api/user/scans', requireCustomAuth, (req: AuthenticatedRequest, res) => {
    const uid = req.authUser!.uid;
    authStore.clearScans(uid);
    return res.json({ ok: true });
  });

  app.post('/api/analyze-message', async (req, res) => {
    const rawMessage = typeof req.body?.message === 'string' ? req.body.message : '';
    const context = (typeof req.body?.context === 'string'
      ? req.body.context
      : 'general') as MessageContext;

    const validation = validateScanInput(rawMessage, 'message');
    if (!validation.valid) {
      return res.status(400).json({ error: validation.error });
    }

    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error:
          'Gemini AI is not configured. Add GEMINI_API_KEY in Settings > Secrets to run live AI message analysis.',
      });
    }

    const signals = extractMessageSignals(validation.normalized);

    const prompt = [
      'Analyze the following message for fraud, phishing, social engineering, fake job offers, courier scams, bank/KYC scams, or digital arrest impersonation.',
      `User-selected context: ${context}`,
      `Extracted structural signals: ${JSON.stringify({
        detectedUrls: signals.detectedUrls,
        matchedCategories: signals.matchedCategories,
        indicators: signals.indicators,
        heuristicScore: signals.heuristicScore,
      })}`,
      'Message to inspect:',
      `"""${validation.normalized}"""`,
    ].join('\n\n');

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3.1-flash-lite',
        contents: prompt,
        config: {
          systemInstruction:
            'You are ScamShield AI, a clear, trustworthy digital safety analyst helping elderly people, students, and everyday users spot scams before they lose money or personal data. Write in simple, calm, plain English without technical jargon. Keep warningSigns and recommendedActions short, concrete, and directly grounded in the submitted text. Never claim to have visited external URLs or verified live domain malware databases.',
          responseMimeType: 'application/json',
          responseSchema: ANALYSIS_SCHEMA,
          thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
        },
      });

      const rawText = (response.text ?? '').trim();
      const parsed = JSON.parse(rawText) as {
        verdict?: string;
        riskScore?: number;
        scamCategory?: string;
        summary?: string;
        warningSigns?: string[];
        recommendedActions?: string[];
        scamShieldAdvice?: string;
      };

      const riskScore = normalizeRiskScore(
        typeof parsed.riskScore === 'number' ? parsed.riskScore : signals.heuristicScore,
      );
      const verdict = sanitizeVerdict(parsed.verdict, riskScore);

      return res.json({
        id: `scan-${Date.now()}`,
        type: 'message',
        input: validation.normalized,
        context,
        verdict,
        riskScore,
        scamCategory: parsed.scamCategory || signals.matchedCategories[0] || 'Message Analysis',
        summary: parsed.summary || 'Review the warning signs and verify independently before acting.',
        warningSigns: Array.isArray(parsed.warningSigns)
          ? parsed.warningSigns.slice(0, 6)
          : signals.indicators,
        recommendedActions: Array.isArray(parsed.recommendedActions)
          ? parsed.recommendedActions.slice(0, 5)
          : ['Verify through an official app or trusted phone number before responding.'],
        scamShieldAdvice:
          parsed.scamShieldAdvice ||
          'Treat unexpected urgent messages as suspicious until independently verified.',
        detectedUrls: signals.detectedUrls,
        urlInspection: signals.urlInspections[0],
        createdAt: new Date().toISOString(),
      });
    } catch (err) {
      const mapped = mapGeminiError(err);
      return res.status(mapped.status).json({ error: mapped.message });
    }
  });

  app.post('/api/analyze-url', async (req, res) => {
    const rawUrl = typeof req.body?.url === 'string' ? req.body.url : '';
    const validation = validateScanInput(rawUrl, 'url');
    if (!validation.valid) {
      return res.status(400).json({ error: validation.error });
    }

    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error:
          'Gemini AI is not configured. Add GEMINI_API_KEY in Settings > Secrets to run live AI link analysis.',
      });
    }

    const inspection = inspectUrlStructure(validation.normalized);

    const prompt = [
      'Assess the phishing and fraud risk of the following URL based ONLY on its domain structure, protocol, impersonation patterns, and phishing indicators.',
      `Submitted URL: ${inspection.originalUrl}`,
      `Structural inspection breakdown: ${JSON.stringify(inspection)}`,
    ].join('\n\n');

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3.1-flash-lite',
        contents: prompt,
        config: {
          systemInstruction:
            'You are ScamShield AI, a clear digital safety analyst evaluating suspicious URLs for non-technical users, elderly citizens, and students. Base your assessment strictly on the URL structure, domain extension, brand impersonation cues, and HTTPS usage provided. Never claim to have browsed, crawled, or executed the live website. Use plain, clear English.',
          responseMimeType: 'application/json',
          responseSchema: ANALYSIS_SCHEMA,
          thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
        },
      });

      const rawText = (response.text ?? '').trim();
      const parsed = JSON.parse(rawText) as {
        verdict?: string;
        riskScore?: number;
        scamCategory?: string;
        summary?: string;
        warningSigns?: string[];
        recommendedActions?: string[];
        scamShieldAdvice?: string;
      };

      const riskScore = normalizeRiskScore(
        typeof parsed.riskScore === 'number' ? parsed.riskScore : inspection.heuristicScore,
      );
      const verdict = sanitizeVerdict(parsed.verdict, riskScore);

      return res.json({
        id: `url-${Date.now()}`,
        type: 'url',
        input: inspection.originalUrl,
        verdict,
        riskScore,
        scamCategory: parsed.scamCategory || 'URL Risk Assessment',
        summary:
          parsed.summary || 'Review the domain details carefully before opening or entering data.',
        warningSigns: Array.isArray(parsed.warningSigns)
          ? parsed.warningSigns.slice(0, 6)
          : inspection.indicators,
        recommendedActions: Array.isArray(parsed.recommendedActions)
          ? parsed.recommendedActions.slice(0, 5)
          : ['Open official services by typing their trusted address directly.'],
        scamShieldAdvice:
          parsed.scamShieldAdvice ||
          'Check the exact domain name carefully before signing in or entering payment details.',
        urlInspection: inspection,
        createdAt: new Date().toISOString(),
      });
    } catch (err) {
      const mapped = mapGeminiError(err);
      return res.status(mapped.status).json({ error: mapped.message });
    }
  });

  app.post('/api/analyze-pdf', async (req, res) => {
    const fileName =
      typeof req.body?.fileName === 'string' && req.body.fileName.trim()
        ? req.body.fileName.trim().slice(0, 180)
        : 'document.pdf';
    const fileSize = typeof req.body?.fileSize === 'number' ? req.body.fileSize : 0;
    const note = typeof req.body?.note === 'string' ? req.body.note.trim().slice(0, 500) : '';
    const rawData = typeof req.body?.base64Data === 'string' ? req.body.base64Data : '';
    const { base64Data } = stripDataUrlPrefix(rawData);

    if (!base64Data || base64Data.length > 12_000_000) {
      return res.status(400).json({
        error: 'Please upload a valid PDF document under 8 MB.',
      });
    }

    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error:
          'Gemini AI is not configured. Add GEMINI_API_KEY in Settings > Secrets to run live AI PDF analysis.',
      });
    }

    const textPrompt = [
      'Inspect this PDF document for fraud, phishing links, fake legal/police/CBI/court notices, fake job offer deposit requests, fake bank KYC letters, or fraudulent invoices.',
      `Uploaded file: ${fileName}${fileSize ? ` (${formatFileSize(fileSize)})` : ''}`,
      note ? `User note about where they received this PDF: ${note}` : '',
    ]
      .filter(Boolean)
      .join('\n\n');

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3.1-flash-lite',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: 'application/pdf',
                data: base64Data,
              },
            },
            { text: textPrompt },
          ],
        },
        config: {
          systemInstruction:
            'You are ScamShield AI, a clear digital safety analyst inspecting PDF documents (such as job offer letters, invoices, KYC forms, or legal notices) for non-technical users, elderly citizens, and students. Read the visible text, links, logos/claims, payment demands, and urgency cues in the PDF. Explain findings in simple, calm plain English.',
          responseMimeType: 'application/json',
          responseSchema: ANALYSIS_SCHEMA,
          thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
        },
      });

      const rawText = (response.text ?? '').trim();
      const parsed = JSON.parse(rawText) as {
        verdict?: string;
        riskScore?: number;
        scamCategory?: string;
        summary?: string;
        warningSigns?: string[];
        recommendedActions?: string[];
        scamShieldAdvice?: string;
      };

      const riskScore = normalizeRiskScore(
        typeof parsed.riskScore === 'number' ? parsed.riskScore : 50,
      );
      const verdict = sanitizeVerdict(parsed.verdict, riskScore);

      return res.json({
        id: `pdf-${Date.now()}`,
        type: 'pdf',
        input: `PDF: ${fileName}${fileSize ? ` (${formatFileSize(fileSize)})` : ''}`,
        context: 'pdf',
        verdict,
        riskScore,
        scamCategory: parsed.scamCategory || 'PDF Document Analysis',
        summary:
          parsed.summary || 'Review the document warning signs carefully before replying or paying.',
        warningSigns: Array.isArray(parsed.warningSigns) ? parsed.warningSigns.slice(0, 6) : [],
        recommendedActions: Array.isArray(parsed.recommendedActions)
          ? parsed.recommendedActions.slice(0, 5)
          : ['Verify the sender independently through official channels before taking action.'],
        scamShieldAdvice:
          parsed.scamShieldAdvice ||
          'Treat unexpected urgent PDF notices or deposit requests as suspicious until verified.',
        createdAt: new Date().toISOString(),
      });
    } catch (err) {
      const mapped = mapGeminiError(err);
      return res.status(mapped.status).json({ error: mapped.message });
    }
  });

  app.post('/api/analyze-image', async (req, res) => {
    const fileName =
      typeof req.body?.fileName === 'string' && req.body.fileName.trim()
        ? req.body.fileName.trim().slice(0, 180)
        : 'screenshot.png';
    const fileSize = typeof req.body?.fileSize === 'number' ? req.body.fileSize : 0;
    const note = typeof req.body?.note === 'string' ? req.body.note.trim().slice(0, 500) : '';
    const rawData = typeof req.body?.base64Data === 'string' ? req.body.base64Data : '';
    const rawMime = typeof req.body?.mimeType === 'string' ? req.body.mimeType.toLowerCase() : '';
    const stripped = stripDataUrlPrefix(rawData);
    const mimeType = stripped.mimeType || rawMime;
    const base64Data = stripped.base64Data;

    if (!ALLOWED_IMAGE_MIME_TYPES.has(mimeType)) {
      return res.status(400).json({
        error: 'Unsupported image format. Please upload a PNG, JPG, WebP, or GIF screenshot.',
      });
    }

    if (!base64Data || base64Data.length > 12_000_000) {
      return res.status(400).json({
        error: 'Please upload a valid image screenshot under 8 MB.',
      });
    }

    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error:
          'Gemini AI is not configured. Add GEMINI_API_KEY in Settings > Secrets to run live AI image analysis.',
      });
    }

    const textPrompt = [
      'Inspect this screenshot or image for scam indicators: fake SMS/WhatsApp chats, UPI QR payment traps, fake payment receipts, phishing URLs, fake bank KYC warnings, fake job offers, or digital arrest threats.',
      `Uploaded image: ${fileName}${fileSize ? ` (${formatFileSize(fileSize)})` : ''}`,
      note ? `User note about this image: ${note}` : '',
    ]
      .filter(Boolean)
      .join('\n\n');

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3.1-flash-lite',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType,
                data: base64Data,
              },
            },
            { text: textPrompt },
          ],
        },
        config: {
          systemInstruction:
            'You are ScamShield AI, a clear digital safety analyst inspecting uploaded screenshots and photos (WhatsApp/SMS screenshots, payment QR requests, receipts, social media offers) for elderly users, students, and everyday readers. Read all text and visual cues in the image and explain risks in simple, plain English.',
          responseMimeType: 'application/json',
          responseSchema: ANALYSIS_SCHEMA,
          thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
        },
      });

      const rawText = (response.text ?? '').trim();
      const parsed = JSON.parse(rawText) as {
        verdict?: string;
        riskScore?: number;
        scamCategory?: string;
        summary?: string;
        warningSigns?: string[];
        recommendedActions?: string[];
        scamShieldAdvice?: string;
      };

      const riskScore = normalizeRiskScore(
        typeof parsed.riskScore === 'number' ? parsed.riskScore : 50,
      );
      const verdict = sanitizeVerdict(parsed.verdict, riskScore);

      return res.json({
        id: `img-${Date.now()}`,
        type: 'image',
        input: `Image: ${fileName}${fileSize ? ` (${formatFileSize(fileSize)})` : ''}`,
        context: 'image',
        verdict,
        riskScore,
        scamCategory: parsed.scamCategory || 'Image & Screenshot Analysis',
        summary:
          parsed.summary || 'Review the warning signs found in this image before acting.',
        warningSigns: Array.isArray(parsed.warningSigns) ? parsed.warningSigns.slice(0, 6) : [],
        recommendedActions: Array.isArray(parsed.recommendedActions)
          ? parsed.recommendedActions.slice(0, 5)
          : ['Verify through official apps before scanning QR codes or sending money.'],
        scamShieldAdvice:
          parsed.scamShieldAdvice ||
          'Never scan a QR code or enter your UPI PIN to receive money.',
        createdAt: new Date().toISOString(),
      });
    } catch (err) {
      const mapped = mapGeminiError(err);
      return res.status(mapped.status).json({ error: mapped.message });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ScamShield AI server listening on http://localhost:${PORT}`);
  });
}

startServer();

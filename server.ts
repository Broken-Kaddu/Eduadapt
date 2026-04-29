import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import fs from "fs";
import dotenv from "dotenv";
import { serverGeminiService } from "./lib/server/gemini.ts";
import multer from "multer";
import { createRequire } from "module";

dotenv.config();

const require = createRequire(import.meta.url);
let pdf: any;
try {
  pdf = require("pdf-parse");
  console.log("pdf-parse loaded successfully.");
} catch (e) {
  console.error("Error loading pdf-parse:", e);
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const upload = multer({ storage: multer.memoryStorage() });

async function startServer() {
  console.log("Starting full server...");
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '50mb' }));

  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  // 1. Working PDF Upload & Parsing
  app.post("/api/upload", upload.single('file'), async (req, res) => {
    console.log(`Received PDF upload request for file: ${req.file?.originalname}`);
    try {
      if (!req.file) {
        console.error("No file in request");
        return res.status(400).json({ error: "No file uploaded" });
      }
      
      if (!pdf) {
        console.error("pdf-parse library is not loaded");
        return res.status(500).json({ error: "PDF parser not available on server" });
      }
      
      console.log(`Parsing PDF buffer of size: ${req.file.buffer.length} bytes`);
      const parsePdf = typeof pdf === 'function' ? pdf : pdf.default;
      if (typeof parsePdf !== 'function') {
        throw new Error("PDF parser is not a function after resolution");
      }
      const data = await parsePdf(req.file.buffer);
      console.log(`Successfully parsed PDF: ${data.numpages} pages, ${data.text.length} characters`);
      
      res.json({ 
        text: data.text,
        filename: req.file.originalname,
        pageCount: data.numpages
      });
    } catch (error: any) {
      console.error("Critical PDF parse error:", error);
      res.status(500).json({ 
        error: "Failed to parse PDF", 
        details: error.message,
        stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
      });
    }
  });

  // 2. AI Content Processing (Summarization, Topics, Questions)
  app.post("/api/process-pdf", async (req, res) => {
    try {
      const { text } = req.body;
      if (!text) return res.status(400).json({ error: "No text provided" });
      const result = await serverGeminiService.analyzePDFContent(text);
      res.json(result);
    } catch (error: any) {
      console.error("AI Processing error:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // 3. Grounded Chat with PDF context
  app.post("/api/chat", async (req, res) => {
    try {
      const { message, context, chatHistory } = req.body;
      const ai = new (await import("@google/genai")).GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: [
          ...chatHistory.map((h: any) => ({ role: h.role, parts: [{ text: h.content }] })),
          { role: "user", parts: [{ text: `You are an AI Tutor. Use the following PDF context to answer the student's question accurately. \n\nCONTEXT: ${context}\n\nQUESTION: ${message}` }] }
        ],
        config: {
          systemInstruction: "Answer based on the provided context. Be helpful, clear, and educational."
        }
      });
      res.json({ text: response.text });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // 4. Active Recall Evaluation
  app.post("/api/evaluate", async (req, res) => {
    try {
      const { question, answer, context } = req.body;
      const result = await serverGeminiService.evaluateRecall(question, answer, context);
      res.json(result);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // 5. Hint Generation
  app.post("/api/hint", async (req, res) => {
    try {
      const { question, context } = req.body;
      const result = await serverGeminiService.generateHint(question, context);
      res.json({ hint: result });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/flashcards/generate", async (req, res) => {
    try {
      const { topic, count } = req.body;
      const result = await serverGeminiService.generateFlashcards(topic, count);
      res.json(result);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/analytics/weak-areas", async (req, res) => {
    try {
      const { performanceHistory } = req.body;
      const result = await serverGeminiService.identifyWeakAreas(performanceHistory);
      res.json(result);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/gemini/plan", async (req, res) => {
    try {
      const { studentProfile } = req.body;
      const ai = new (await import("@google/genai")).GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `Generate a personalized learning path for a student with the following profile: ${JSON.stringify(studentProfile)}. Provide topics and difficulty levels.`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: (await import("@google/genai")).Type.OBJECT,
            properties: {
              path: {
                type: (await import("@google/genai")).Type.ARRAY,
                items: {
                  type: (await import("@google/genai")).Type.OBJECT,
                  properties: {
                    topic: { type: (await import("@google/genai")).Type.STRING },
                    description: { type: (await import("@google/genai")).Type.STRING },
                    difficulty: { type: (await import("@google/genai")).Type.STRING }
                  }
                }
              }
            }
          }
        }
      });
      res.json(JSON.parse(response.text));
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    console.log("Initializing Vite...");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Minimal server running on http://localhost:${PORT}`);
    fs.writeFileSync('.server_started', new Date().toISOString());
  });
}

startServer().catch(err => {
  console.error("Minimal server crash:", err);
  fs.writeFileSync('.server_error', err.stack || err.message);
});

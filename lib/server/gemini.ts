import { GoogleGenAI, Type } from "@google/genai";

let aiInstance: GoogleGenAI | null = null;

function getAI() {
  if (!aiInstance) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY is not set.");
    }
    aiInstance = new GoogleGenAI({ apiKey });
  }
  return aiInstance;
}

export const serverGeminiService = {
  async evaluateRecall(question: string, studentAnswer: string, contextContent: string) {
    const ai = getAI();
    
    const prompt = `
      You are an expert evaluator for active recall learning.
      Context: "${contextContent.substring(0, 10000)}"
      Question for Student: "${question}"
      Student's Explanation: "${studentAnswer}"
      
      Evaluate based on CONCEPTUAL CORRECTNESS and INTENT, not exact keyword matching.
      Identify:
      1. What they understood correctly.
      2. What was missing or shallow.
      3. Specific misconceptions.
      4. A "Model Answer" for their reference (reveal only now).
    `;

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            score: { type: Type.NUMBER },
            isCorrect: { type: Type.BOOLEAN },
            correctPoints: { type: Type.ARRAY, items: { type: Type.STRING } },
            missingPoints: { type: Type.ARRAY, items: { type: Type.STRING } },
            misconceptions: { type: Type.ARRAY, items: { type: Type.STRING } },
            feedback: { type: Type.STRING },
            modelAnswer: { type: Type.STRING }
          },
          required: ["score", "feedback", "isCorrect", "modelAnswer"]
        }
      }
    });

    return JSON.parse(response.text);
  },

  async generateHint(question: string, contextContent: string) {
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `
        The student is stuck on this question: "${question}"
        Context: "${contextContent.substring(0, 10000)}"
        Provide a subtle, helpful hint that encourages them to think. 
        DO NOT give the answer. Use analogies or point them to specific concepts in the context.
      `,
    });

    return response.text;
  },

  async analyzePDFContent(text: string) {
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `
        Analyze the following text extracted from a document: "${text.substring(0, 40000)}"
        Summarize the key concepts, extract main topics, and generate initial study questions.
      `,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING },
            topics: { type: Type.ARRAY, items: { type: Type.STRING } },
            keyTerms: { type: Type.ARRAY, items: { 
              type: Type.OBJECT, 
              properties: { 
                term: { type: Type.STRING }, 
                definition: { type: Type.STRING } 
              } 
            }},
            studyQuestions: { type: Type.ARRAY, items: { type: Type.STRING } }
          },
          required: ["summary", "topics", "studyQuestions"]
        }
      }
    });

    return JSON.parse(response.text);
  },

  async generateFlashcards(topic: string, count: number = 8) {
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Generate ${count} high-quality interactive flashcards for the topic: "${topic}". 
      Each flashcard should have a 'front' (question or concept) and a 'back' (detailed explanation or answer).
      Focus on deep understanding and conceptual clarity.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              front: { type: Type.STRING },
              back: { type: Type.STRING },
              topic: { type: Type.STRING }
            },
            required: ["front", "back"]
          }
        }
      }
    });

    return JSON.parse(response.text);
  },

  async identifyWeakAreas(performanceHistory: string[]) {
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Analyze the following student performance history:
      ${performanceHistory.join("\n")}
      
      Identify:
      1. Top 3 weak areas or topics where the student is struggling.
      2. Specific, actionable recommendations for improvement.
      3. A summary strategy for overall mastery.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            weakTopics: { type: Type.ARRAY, items: { type: Type.STRING } },
            recommendations: { type: Type.ARRAY, items: { type: Type.STRING } },
            summary: { type: Type.STRING }
          },
          required: ["weakTopics", "recommendations", "summary"]
        }
      }
    });

    return JSON.parse(response.text);
  }
};

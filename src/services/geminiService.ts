export const geminiService = {
  async uploadPDF(file: File) {
    const formData = new FormData();
    formData.append('file', file);

    const response = await fetch('/api/upload', {
      method: 'POST',
      body: formData
    });
    
    if (!response.ok) throw new Error('Failed to upload PDF');
    return response.json();
  },

  async processPDFContent(text: string) {
    const response = await fetch('/api/process-pdf', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text })
    });
    if (!response.ok) throw new Error('PDF analysis failed');
    return response.json();
  },

  async evaluateRecall(question: string, studentAnswer: string, context: string) {
    const response = await fetch('/api/evaluate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question, answer: studentAnswer, context })
    });
    if (!response.ok) throw new Error('Evaluation failed');
    return response.json();
  },

  async tutorChat(message: string, context: string, chatHistory: any[]) {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message, context, chatHistory })
    });
    if (!response.ok) throw new Error('Chat failed');
    const data = await response.json();
    return data.text;
  },

  async generateHint(question: string, context: string) {
    const response = await fetch('/api/hint', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question, context })
    });
    if (!response.ok) throw new Error('Hint generation failed');
    const data = await response.json();
    return data.hint;
  },

  async generatePersonalizedPlan(studentProfile: any) {
    const response = await fetch('/api/gemini/plan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ studentProfile })
    });
    if (!response.ok) throw new Error('Plan generation failed');
    return response.json();
  },

  async identifyWeakAreas(performanceHistory: any[]) {
    const response = await fetch('/api/analytics/weak-areas', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ performanceHistory })
    });
    if (!response.ok) throw new Error('Analytics failed');
    return response.json();
  },

  async generateFlashcards(topic: string, count: number = 8) {
    const response = await fetch('/api/flashcards/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ topic, count })
    });
    if (!response.ok) throw new Error('Flashcard generation failed');
    return response.json();
  },

  async generateQuiz(topic: string, performance: any) {
    console.log("Generating quiz:", topic, performance);
    return [];
  }
};

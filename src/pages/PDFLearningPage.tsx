import React, { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ArrowLeft, BrainCircuit, Sparkles, Send, 
  MessageSquare, Brain, Lightbulb, CheckCircle2, 
  AlertCircle, ChevronRight, LayoutPanelLeft, 
  Target, Award, RefreshCcw, BookOpen, ScrollText
} from 'lucide-react';
import { geminiService } from '../services/geminiService';
import { useAuth } from '../lib/AuthContext';
import { db } from '../lib/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';

const PDFLearningPage: React.FC = () => {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [learningContent, setLearningContent] = useState<any>(location.state?.pdfData || null);
  const [mode, setMode] = useState<'recall' | 'chat'>('recall');
  
  // Recall State
  const [currentQuestionIdx, setCurrentQuestionIdx] = useState(0);
  const [studentAnswer, setStudentAnswer] = useState('');
  const [evaluation, setEvaluation] = useState<any>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [hint, setHint] = useState('');
  const [sessionProgress, setSessionProgress] = useState({ mastered: 0, total: 0 });

  // Chat State
  const [chatMessage, setChatMessage] = useState('');
  const [chatHistory, setChatHistory] = useState<any[]>([]);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const feedbackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!learningContent) {
      navigate('/');
    } else {
      setSessionProgress({ mastered: 0, total: learningContent.studyQuestions?.length || 0 });
    }
  }, [learningContent]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatHistory]);

  const handleEvaluate = async () => {
    if (!studentAnswer.trim() || !learningContent) return;
    setIsProcessing(true);
    try {
      const currentQ = learningContent.studyQuestions[currentQuestionIdx];
      const result = await geminiService.evaluateRecall(
        currentQ,
        studentAnswer,
        learningContent.text
      );
      setEvaluation(result);
      if (result.isCorrect) {
        setSessionProgress(prev => ({ ...prev, mastered: Math.min(prev.mastered + 1, prev.total) }));
      }

      // Save to Analytics
      if (user) {
        await addDoc(collection(db, 'recall_attempts'), {
          userId: user.uid,
          question: currentQ,
          score: result.score,
          isCorrect: result.isCorrect,
          topic: learningContent.topics[0] || 'General',
          timestamp: serverTimestamp()
        });
      }

      setTimeout(() => feedbackRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
    } catch (error) {
      console.error("Evaluation error:", error);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleChat = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!chatMessage.trim() || !learningContent || isProcessing) return;

    const userMsg = { role: 'user', content: chatMessage };
    setChatHistory(prev => [...prev, userMsg]);
    setChatMessage('');
    setIsProcessing(true);

    try {
      const aiResponse = await geminiService.tutorChat(
        chatMessage,
        learningContent.text,
        chatHistory
      );
      setChatHistory(prev => [...prev, { role: 'model', content: aiResponse }]);
    } catch (error) {
      console.error("Chat error:", error);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleHint = async () => {
    if (!learningContent) return;
    setIsProcessing(true);
    try {
      const currentQ = learningContent.studyQuestions[currentQuestionIdx];
      const hintRes = await geminiService.generateHint(currentQ, learningContent.text);
      setHint(hintRes);
    } catch (error) {
      console.error("Hint error:", error);
    } finally {
      setIsProcessing(false);
    }
  };

  const skipQuestion = () => {
    setCurrentQuestionIdx((prev) => (prev + 1) % learningContent.studyQuestions.length);
    setStudentAnswer('');
    setEvaluation(null);
    setHint('');
  };

  if (!learningContent) return null;

  return (
    <div className="min-h-screen bg-[#FBFBFA] flex flex-col lg:flex-row h-screen overflow-hidden">
      
      {/* LEFT SIDEBAR: Topic Outline & Progress */}
      <aside className="w-80 bg-white border-r border-[#E4E3E0] flex flex-col h-full hidden lg:flex">
        <div className="p-8 pb-4 border-b border-gray-100">
          <button onClick={() => navigate('/')} className="flex items-center gap-2 text-gray-400 hover:text-gray-600 font-bold text-[10px] uppercase tracking-widest mb-10 transition-all">
            <ArrowLeft size={16} /> Exit Workspace
          </button>
          
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-gray-50 rounded-lg text-[10px] font-bold text-gray-400 uppercase tracking-widest border border-gray-100 mb-6 w-full overflow-hidden">
            <ScrollText size={12} /> {learningContent.filename}
          </div>

          <div className="space-y-1 mb-8">
            <h2 className="text-[11px] font-black text-gray-400 uppercase tracking-widest mb-4 flex items-center gap-2">
              <Award size={14} className="text-primary" /> Learning Journey
            </h2>
            <div className="flex items-center justify-between text-[11px] text-gray-500 font-bold mb-2">
              <span>{Math.round((sessionProgress.mastered / sessionProgress.total) * 100)}% Mastered</span>
              <span>{sessionProgress.mastered}/{sessionProgress.total}</span>
            </div>
            <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
              <motion.div 
                initial={{ width: 0 }}
                animate={{ width: `${(sessionProgress.mastered / sessionProgress.total) * 100}%` }}
                className="h-full bg-primary"
              />
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-8">
          <div>
            <h3 className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-4">Material Outline</h3>
            {learningContent.topics?.map((topic: string, i: number) => (
              <div key={topic} className="flex items-start gap-3 p-3 rounded-xl hover:bg-gray-50 cursor-pointer transition-all group">
                <div className="w-6 h-6 rounded-lg bg-gray-100 group-hover:bg-primary/10 flex items-center justify-center text-[10px] font-bold text-gray-400 group-hover:text-primary transition-all">
                  {i + 1}
                </div>
                <span className="text-xs font-semibold text-gray-600 leading-tight">{topic}</span>
              </div>
            ))}
          </div>

          <div>
            <h3 className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-4">Suggested Queries</h3>
            <div className="space-y-2">
              {['Explain the main thesis', 'Summarize key takeaways', 'List technical definitions'].map((q) => (
                <button 
                  key={q}
                  onClick={() => { setMode('chat'); setChatMessage(q); }}
                  className="w-full text-left p-3 rounded-xl bg-gray-50 border border-transparent hover:border-primary/20 text-[11px] font-medium text-gray-500 hover:text-primary transition-all"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        </div>
      </aside>

      {/* MAIN WORKSPACE */}
      <main className="flex-1 flex flex-col h-full bg-white lg:rounded-l-[2.5rem] shadow-2xl relative overflow-hidden">
        
        {/* Workspace Mode Header */}
        <header className="px-8 py-6 border-b border-[#E4E3E0] flex items-center justify-between z-10 bg-white/80 backdrop-blur-md sticky top-0">
          <div className="flex bg-gray-100 p-1 rounded-xl">
            <button 
              onClick={() => setMode('recall')}
              className={`flex items-center gap-2 px-6 py-2 rounded-lg text-xs font-bold transition-all ${mode === 'recall' ? 'bg-white text-primary shadow-sm' : 'text-gray-400 hover:text-gray-600'}`}
            >
              <Brain size={14} /> Active Recall
            </button>
            <button 
              onClick={() => setMode('chat')}
              className={`flex items-center gap-2 px-6 py-2 rounded-lg text-xs font-bold transition-all ${mode === 'chat' ? 'bg-white text-primary shadow-sm' : 'text-gray-400 hover:text-gray-600'}`}
            >
              <MessageSquare size={14} /> Chat with AI
            </button>
          </div>

          <div className="hidden sm:flex items-center gap-3">
            <span className="text-[10px] font-black text-gray-300 uppercase tracking-widest">Workspace ID: #{Math.random().toString(36).substr(2, 6).toUpperCase()}</span>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto w-full max-w-4xl mx-auto px-4 py-12">
          <AnimatePresence mode="wait">
            {mode === 'recall' ? (
              <motion.section 
                key="recall-mode"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="space-y-12"
              >
                {/* Question Info */}
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="px-2 py-0.5 bg-primary/10 text-primary text-[10px] font-black uppercase tracking-widest rounded-md">
                      Level: Essential Concept
                    </div>
                    <span className="text-gray-300 font-bold">•</span>
                    <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Question {currentQuestionIdx + 1} of {learningContent.studyQuestions.length}</span>
                  </div>
                  <h2 className="text-4xl font-display font-medium text-gray-900 leading-tight">
                    {learningContent.studyQuestions[currentQuestionIdx]}
                  </h2>
                </div>

                {/* Input Area */}
                <div className="relative">
                  <textarea
                    value={studentAnswer}
                    onChange={(e) => setStudentAnswer(e.target.value)}
                    placeholder="Enter your explanation based on the material... Use technical terms where possible."
                    className="w-full h-80 bg-gray-50 border-2 border-transparent focus:border-primary/20 rounded-[2.5rem] p-10 text-xl text-gray-800 placeholder:text-gray-300 focus:outline-none transition-all shadow-inner resize-none"
                  />
                  <div className="absolute bottom-6 right-8 flex items-center gap-4">
                    <button 
                      onClick={handleHint}
                      className="p-4 bg-white text-amber-500 rounded-2xl shadow-lg border border-amber-100 hover:scale-105 transition-all group"
                      title="Get a hint"
                    >
                      <Lightbulb size={24} className="group-hover:rotate-12 transition-all" />
                    </button>
                    <button
                      onClick={handleEvaluate}
                      disabled={!studentAnswer.trim() || isProcessing}
                      className="px-10 py-5 bg-primary text-white rounded-3xl font-bold flex items-center gap-3 shadow-xl shadow-primary/20 hover:scale-105 active:scale-95 disabled:opacity-50 disabled:scale-100 transition-all"
                    >
                      {isProcessing ? 'Evaluating...' : 'Check Mastery'} <ChevronRight size={24} />
                    </button>
                  </div>
                </div>

                {hint && (
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="p-6 bg-amber-50 rounded-3xl border border-amber-100 text-amber-800 italic text-sm leading-relaxed"
                  >
                    <span className="font-bold flex items-center gap-1 mb-1 uppercase tracking-widest text-[10px] text-amber-600"><Lightbulb size={12} /> Tutor Suggestion:</span>
                    {hint}
                  </motion.div>
                )}

                {/* Feedback Section */}
                {evaluation && (
                  <motion.div 
                    ref={feedbackRef}
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="space-y-8 pb-12"
                  >
                    <div className="p-10 bg-white rounded-[3rem] border border-gray-100 shadow-2xl relative overflow-hidden">
                      <div className={`absolute top-0 right-0 w-4 h-full ${evaluation.score > 80 ? 'bg-emerald-500' : evaluation.score > 50 ? 'bg-amber-500' : 'bg-red-500'}`} />
                      
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-8 mb-10">
                        <div className="flex items-center gap-6">
                          <div className={`w-28 h-28 rounded-full flex items-center justify-center text-4xl font-display font-bold text-white shadow-xl ${evaluation.score > 80 ? 'bg-emerald-500' : evaluation.score > 50 ? 'bg-amber-500' : 'bg-red-500'}`}>
                            {Math.round(evaluation.score)}
                          </div>
                          <div>
                            <div className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Knowledge Density Score</div>
                            <h3 className="text-2xl font-bold text-gray-900 leading-tight">
                              {evaluation.score > 80 ? 'Excellent Mastery' : evaluation.score > 50 ? 'Intermediate Recall' : 'Fundamental Gap'}
                            </h3>
                          </div>
                        </div>
                        <button 
                          onClick={skipQuestion}
                          className="px-8 py-4 bg-gray-900 text-white rounded-2xl font-bold flex items-center gap-2 hover:bg-black transition-all"
                        >
                          Next Concept <ChevronRight size={20} />
                        </button>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-12 border-t border-gray-100 pt-10">
                        <div>
                          <h4 className="flex items-center gap-2 text-xs font-black text-emerald-600 uppercase tracking-widest mb-6">
                            <CheckCircle2 size={16} /> ACCURATE POINTS
                          </h4>
                          <div className="space-y-4">
                            {evaluation.correctPoints?.map((p: string, i: number) => (
                              <div key={i} className="flex items-start gap-3 text-sm text-gray-600 leading-relaxed font-medium">
                                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-2 shrink-0" /> {p}
                              </div>
                            ))}
                          </div>
                        </div>
                        <div>
                          <h4 className="flex items-center gap-2 text-xs font-black text-amber-600 uppercase tracking-widest mb-6">
                            <AlertCircle size={16} /> MISSING DEPTH
                          </h4>
                          <div className="space-y-4">
                            {evaluation.missingPoints?.map((p: string, i: number) => (
                              <div key={i} className="flex items-start gap-3 text-sm text-gray-600 leading-relaxed font-medium">
                                <div className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-2 shrink-0" /> {p}
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>

                      {evaluation.misconceptions?.length > 0 && (
                        <div className="mt-10 p-6 bg-red-50 rounded-2xl border border-red-100">
                          <h4 className="text-[10px] font-black text-red-600 uppercase tracking-widest mb-3 flex items-center gap-2">
                            <AlertCircle size={14} /> Misconceptions Detected
                          </h4>
                          {evaluation.misconceptions.map((m: string, i: number) => (
                            <p key={i} className="text-xs text-red-800 mb-1">• {m}</p>
                          ))}
                        </div>
                      )}

                      <div className="mt-10 p-8 bg-gray-50 rounded-[2rem] border border-gray-100">
                        <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-4 block">AI Tutor Commentary</span>
                        <p className="text-lg text-gray-800 italic leading-relaxed font-display">"{evaluation.feedback}"</p>
                      </div>

                      <div className="mt-8 p-10 bg-primary/[0.03] rounded-[2.5rem] border border-primary/10">
                        <h4 className="text-xs font-black text-primary uppercase tracking-widest mb-6 flex items-center gap-2 underline decoration-primary/20 decoration-4 underline-offset-8">
                          <BookOpen size={16} /> Reference Analysis
                        </h4>
                        <p className="text-sm text-gray-600 leading-relaxed font-sans">{evaluation.modelAnswer}</p>
                      </div>
                    </div>
                  </motion.div>
                )}
              </motion.section>
            ) : (
              <motion.section 
                key="chat-mode"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="flex flex-col h-full space-y-6"
              >
                <div className="flex-1 space-y-6 min-h-[400px]">
                  {chatHistory.length === 0 && (
                    <div className="text-center py-20">
                      <div className="w-16 h-16 bg-gray-50 rounded-2xl flex items-center justify-center text-gray-400 mx-auto mb-6">
                        <MessageSquare size={32} />
                      </div>
                      <h3 className="text-xl font-bold text-gray-900 mb-2">Workspace AI Tutor</h3>
                      <p className="text-gray-500 max-w-sm mx-auto text-sm leading-relaxed">Ask anything about the material. I can explain complex ideas, find definitions, or summarize sections.</p>
                    </div>
                  )}

                  {chatHistory.map((msg, i) => (
                    <motion.div 
                      key={i}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                      <div className={`max-w-[85%] p-6 rounded-3xl text-sm leading-relaxed shadow-sm ${msg.role === 'user' ? 'bg-primary text-white rounded-tr-none' : 'bg-white border border-gray-100 text-gray-800 rounded-tl-none font-medium'}`}>
                        {msg.content}
                      </div>
                    </motion.div>
                  ))}
                  {isProcessing && (
                    <div className="flex justify-start">
                      <div className="bg-gray-50 p-6 rounded-3xl rounded-tl-none flex gap-2">
                        <motion.div animate={{ scale: [1, 1.2, 1] }} transition={{ repeat: Infinity, duration: 0.8 }} className="w-2 h-2 bg-gray-300 rounded-full" />
                        <motion.div animate={{ scale: [1, 1.2, 1] }} transition={{ repeat: Infinity, duration: 0.8, delay: 0.2 }} className="w-2 h-2 bg-gray-300 rounded-full" />
                        <motion.div animate={{ scale: [1, 1.2, 1] }} transition={{ repeat: Infinity, duration: 0.8, delay: 0.4 }} className="w-2 h-2 bg-gray-300 rounded-full" />
                      </div>
                    </div>
                  )}
                  <div ref={chatEndRef} />
                </div>

                <div className="sticky bottom-0 bg-white pt-6 pb-2">
                  <form onSubmit={handleChat} className="relative">
                    <input
                      value={chatMessage}
                      onChange={(e) => setChatMessage(e.target.value)}
                      placeholder="Type your question about the content..."
                      className="w-full px-8 py-6 bg-gray-50 border-2 border-transparent focus:border-primary/20 rounded-3xl text-lg focus:outline-none transition-all pr-24 shadow-inner"
                    />
                    <button 
                      type="submit"
                      disabled={!chatMessage.trim() || isProcessing}
                      className="absolute right-3 top-3 bottom-3 px-6 bg-primary text-white rounded-2xl font-bold shadow-lg shadow-primary/20 hover:scale-105 active:scale-95 disabled:opacity-50 transition-all"
                    >
                      <Send size={24} />
                    </button>
                  </form>
                </div>
              </motion.section>
            )}
          </AnimatePresence>
        </div>
      </main>

      {/* RIGHT SIDEBAR: Stats & Analytics */}
      <aside className="w-80 bg-[#FBFBFA] border-l border-[#E4E3E0] p-8 hidden xl:flex flex-col h-full sticky top-0">
        <h2 className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-10">Insights Panel</h2>
        
        <div className="space-y-12">
          {/* Key Terms */}
          <section>
            <h3 className="text-[11px] font-black text-gray-900 uppercase tracking-widest mb-6 flex items-center gap-2">
              <Target size={14} className="text-primary" /> Key Concepts
            </h3>
            <div className="space-y-4">
              {learningContent.keyTerms?.slice(0, 4).map((item: any, i: number) => (
                <div key={i} className="group">
                  <p className="text-sm font-bold text-gray-900 mb-1 group-hover:text-primary transition-all">{item.term}</p>
                  <p className="text-xs text-gray-500 leading-relaxed line-clamp-2">{item.definition}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Quick Recap */}
          <section className="bg-white p-6 rounded-[2rem] border border-[#E4E3E0] shadow-sm">
            <h3 className="text-[11px] font-black text-gray-400 uppercase tracking-widest mb-4">Executive Summary</h3>
            <p className="text-xs text-gray-600 leading-relaxed line-clamp-[8] font-medium">
              {learningContent.summary}
            </p>
          </section>

          <footer className="mt-auto">
            <div className="p-6 bg-primary/5 rounded-3xl border border-primary/10">
              <BrainCircuit size={32} className="text-primary mb-4" />
              <p className="text-xs font-bold text-gray-800 leading-tight">Mastery Engine active.</p>
              <p className="text-[10px] text-gray-500 mt-2">Analysis grounded in {learningContent.filename}.</p>
            </div>
          </footer>
        </div>
      </aside>
    </div>
  );
};

export default PDFLearningPage;

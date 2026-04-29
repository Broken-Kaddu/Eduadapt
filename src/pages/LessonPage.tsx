import React, { useState, useEffect } from 'react';
import { collection, query, getDocs, doc, getDoc, setDoc, addDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAuth } from '../lib/AuthContext';
import { geminiService } from '../services/geminiService';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronRight, ChevronLeft, BrainCircuit, CheckCircle, HelpCircle, ArrowRight, Award, Zap, X } from 'lucide-react';
import ReactMarkdown from 'react-markdown';

import { useNavigate, useLocation } from 'react-router-dom';

interface LessonPageProps {
  onNavigate?: (page: string, params?: any) => void;
}

const LessonPage: React.FC<LessonPageProps> = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { courseId, lessonId } = location.state || {};
  const [lesson, setLesson] = useState<any>(null);
  const [course, setCourse] = useState<any>(null);
  const [quiz, setQuiz] = useState<any[]>([]);
  const [quizOpen, setQuizOpen] = useState(false);
  const [currentQuizIndex, setCurrentQuizIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [showResults, setShowResults] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const courseSnap = await getDoc(doc(db, 'courses', courseId));
        setCourse(courseSnap.data());

        // For simplicity, if lessonId is 'first', find the first lesson
        let currentLessonId = lessonId;
        if (lessonId === 'first') {
          const q = query(collection(db, 'courses', courseId, 'lessons'));
          const snapshot = await getDocs(q);
          if (!snapshot.empty) {
            currentLessonId = snapshot.docs[0].id;
            setLesson({ id: snapshot.docs[0].id, ...snapshot.docs[0].data() });
          } else {
            // Seed a lesson if empty
            const seedLesson = {
              title: "Introduction",
              content: `# Welcome to ${courseSnap.data()?.title}\n\nIn this lesson, we will explore the fundamental principles. AI has analyzed your learning style and optimized this content for **${user?.displayName || 'you'}**.\n\n### Key Concepts\n- Fundamental Invariant\n- Practical Application\n- Advanced Systems\n\nTake your time to understand each point. Click 'Take Quiz' when you are ready.`,
              type: 'text',
              difficulty: 1
            };
            const docRef = await addDoc(collection(db, 'courses', courseId, 'lessons'), seedLesson);
            setLesson({ id: docRef.id, ...seedLesson });
          }
        } else {
          const lessonSnap = await getDoc(doc(db, 'courses', courseId, 'lessons', lessonId));
          setLesson({ id: lessonId, ...lessonSnap.data() });
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [courseId, lessonId]);

  const handleStartQuiz = async () => {
    setLoading(true);
    try {
      const gQuiz = await geminiService.generateQuiz(lesson.title, { history: [] });
      setQuiz(gQuiz);
      setQuizOpen(true);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleAnswer = (answer: string) => {
    if (answer === quiz[currentQuizIndex].correctAnswer) {
      setScore(prev => prev + 1);
    }
    
    if (currentQuizIndex + 1 < quiz.length) {
      setCurrentQuizIndex(prev => prev + 1);
    } else {
      setShowResults(true);
      completeLesson();
    }
  };

  const completeLesson = async () => {
    if (!user) return;
    const progressRef = doc(db, 'progress', `${user.uid}_${lesson.id}`);
    await setDoc(progressRef, {
      userId: user.uid,
      lessonId: lesson.id,
      courseId,
      courseTitle: course.title,
      status: 'completed',
      score: Math.round((score / quiz.length) * 100) || 100,
      lastAccessed: new Date().toISOString()
    });
  };

  if (loading) return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
      <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1 }}><BrainCircuit className="text-primary" size={48} /></motion.div>
      <p className="text-gray-500 font-medium animate-pulse">AI is personalizing your module...</p>
    </div>
  );

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 lg:py-12">
      <div className="flex items-center gap-2 text-sm text-gray-500 mb-6">
        <button onClick={() => navigate('/courses')} className="hover:text-primary transition-colors">Courses</button>
        <ChevronRight size={14} />
        <span className="font-semibold text-gray-900 truncate max-w-[200px]">{course?.title}</span>
      </div>

      <div className="flex flex-col lg:flex-row gap-12">
        {/* Main Content */}
        <div className="flex-grow">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="bg-white p-8 lg:p-12 rounded-[2.5rem] shadow-sm border border-gray-100"
          >
            <h1 className="text-4xl font-bold mb-8">{lesson?.title}</h1>
            <div className="markdown-body prose prose-slate lg:prose-xl max-w-none mb-12">
              <ReactMarkdown>{lesson?.content}</ReactMarkdown>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-between pt-8 border-t border-gray-100 gap-6">
              <button className="flex items-center gap-2 text-gray-500 font-bold hover:text-gray-900">
                <ChevronLeft size={20} /> Previous
              </button>
              <div className="flex gap-4">
                <button 
                  onClick={() => navigate('/tutor')}
                  className="px-6 py-4 rounded-2xl border border-gray-200 font-bold flex items-center gap-2 hover:bg-gray-50 transition-all"
                >
                  <HelpCircle size={20} className="text-orange-500" /> Ask AI Tutor
                </button>
                <button 
                  onClick={handleStartQuiz}
                  className="px-8 py-4 bg-primary text-white rounded-2xl font-bold flex items-center gap-2 shadow-lg shadow-primary/20 hover:bg-primary-dark transition-all"
                >
                  <BrainCircuit size={20} /> Take AI Quiz
                </button>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Sidebar */}
        <div className="w-full lg:w-72 space-y-6">
          <div className="p-6 rounded-[2rem] bg-gray-900 text-white shadow-xl">
            <h3 className="font-bold flex items-center gap-2 mb-4"><Zap size={18} className="text-accent" /> Adaptive Stats</h3>
            <div className="space-y-4">
              <div className="flex justify-between items-center text-sm">
                <span className="text-gray-400">Pace</span>
                <span className="font-bold">Optimized</span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-gray-400">Style</span>
                <span className="font-bold uppercase tracking-wider text-[10px] bg-white/10 px-2 py-1 rounded">Visual-Textual</span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-gray-400">Retention Goal</span>
                <span className="font-bold text-accent">90%+</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Quiz Modal */}
      <AnimatePresence>
        {quizOpen && (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-gray-900/40 backdrop-blur-md flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, y: 20 }}
              className="bg-white w-full max-w-2xl rounded-[3rem] shadow-2xl overflow-hidden"
            >
              {!showResults ? (
                <div className="p-8 lg:p-12">
                  <div className="flex justify-between items-center mb-8">
                    <div className="text-sm font-bold text-primary uppercase tracking-widest">Question {currentQuizIndex + 1} of {quiz.length}</div>
                    <button onClick={() => setQuizOpen(false)} className="p-2 hover:bg-gray-100 rounded-xl transition-colors"><X size={20} /></button>
                  </div>
                  <h2 className="text-2xl font-bold mb-8 leading-tight">{quiz[currentQuizIndex].question}</h2>
                  <div className="grid grid-cols-1 gap-4">
                    {quiz[currentQuizIndex].options.map((opt: string, i: number) => (
                      <button
                        key={i}
                        onClick={() => handleAnswer(opt)}
                        className="w-full text-left p-6 rounded-2xl border border-gray-100 hover:border-primary hover:bg-primary/5 font-medium transition-all group"
                      >
                         <span className="mr-4 text-gray-300 group-hover:text-primary transition-colors">{String.fromCharCode(65 + i)})</span> {opt}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="p-12 text-center">
                  <div className="bg-primary/10 w-24 h-24 rounded-[2rem] flex items-center justify-center text-primary mx-auto mb-8">
                    <Award size={48} />
                  </div>
                  <h2 className="text-3xl font-bold mb-2">Lesson Complete!</h2>
                  <p className="text-gray-500 mb-8 text-lg">You scored <span className="text-primary font-bold">{Math.round((score / quiz.length) * 100)}%</span></p>
                  <div className="bg-gray-50 p-6 rounded-3xl mb-8 border border-gray-100 italic text-gray-600">
                    "Great work! Your spatial understanding is improving. I've unlocked the next module for you."
                  </div>
                  <button 
                    onClick={() => { setQuizOpen(false); navigate('/dashboard'); }}
                    className="w-full py-5 bg-primary text-white rounded-2xl font-bold shadow-xl shadow-primary/20 flex items-center justify-center gap-2 text-lg active:scale-95 transition-all"
                  >
                    Return to Dashboard <ArrowRight size={20} />
                  </button>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default LessonPage;

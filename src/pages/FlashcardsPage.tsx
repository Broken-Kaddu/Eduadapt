import React, { useState, useEffect } from 'react';
import { useAuth } from '../lib/AuthContext';
import { db } from '../lib/firebase';
import { collection, query, where, getDocs, addDoc, updateDoc, doc, serverTimestamp, orderBy } from 'firebase/firestore';
import { motion, AnimatePresence } from 'motion/react';
import { BrainCircuit, ChevronLeft, ChevronRight, RotateCcw, CheckCircle2, XCircle, Plus, Trash2, Sparkles, Filter, BookOpen, Zap } from 'lucide-react';
import { geminiService } from '../services/geminiService';

interface Flashcard {
  id: string;
  front: string;
  back: string;
  topic: string;
  difficulty?: 'easy' | 'medium' | 'hard';
  nextReview?: any;
  memoryStrength: number;
}

const FlashcardsPage: React.FC = () => {
  const { user } = useAuth();
  const [cards, setCards] = useState<Flashcard[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newTopic, setNewTopic] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);

  useEffect(() => {
    if (user) {
      loadCards();
    }
  }, [user]);

  const loadCards = async () => {
    setLoading(true);
    try {
      const q = query(
        collection(db, 'flashcards'),
        where('userId', '==', user?.uid)
      );
      const querySnapshot = await getDocs(q);
      const loadedCards = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Flashcard[];
      
      // Sort in memory to avoid needing a Firestore composite index
      loadedCards.sort((a, b) => {
        const dateA = a.nextReview ? new Date(a.nextReview) : new Date(0);
        const dateB = b.nextReview ? new Date(b.nextReview) : new Date(0);
        return dateA.getTime() - dateB.getTime();
      });
      
      setCards(loadedCards);
    } catch (error) {
      console.error("Error loading cards:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateCards = async () => {
    if (!newTopic.trim()) return;
    setIsGenerating(true);
    try {
      const generated = await geminiService.generateFlashcards(newTopic, 5);
      const batchPromises = generated.map((card: any) => 
        addDoc(collection(db, 'flashcards'), {
          ...card,
          userId: user?.uid,
          topic: newTopic,
          memoryStrength: 10,
          nextReview: serverTimestamp(),
          createdAt: serverTimestamp()
        })
      );
      await Promise.all(batchPromises);
      await loadCards();
      setShowAddModal(false);
      setNewTopic('');
    } catch (error) {
      console.error("Error generating cards:", error);
    } finally {
      setIsGenerating(false);
    }
  };

  const updateCardStrength = async (difficulty: 'easy' | 'medium' | 'hard') => {
    const card = cards[currentIndex];
    let interval = 1; // days
    let newStrength = card.memoryStrength || 10;

    if (difficulty === 'easy') {
      interval = 7;
      newStrength += 20;
    } else if (difficulty === 'medium') {
      interval = 2;
      newStrength += 10;
    } else {
      interval = 0; // review again very soon
      newStrength = Math.max(5, newStrength - 10);
    }

    const nextReview = new Date();
    nextReview.setDate(nextReview.getDate() + interval);

    try {
      await updateDoc(doc(db, 'flashcards', card.id), {
        memoryStrength: newStrength,
        nextReview: nextReview.toISOString(),
        lastReviewed: serverTimestamp()
      });
      
      // Move to next card or loop back
      if (currentIndex < cards.length - 1) {
        setCurrentIndex(prev => prev + 1);
        setIsFlipped(false);
      } else {
        // All cards for now
        alert("You've completed your review for now!");
        loadCards();
        setCurrentIndex(0);
        setIsFlipped(false);
      }
    } catch (error) {
      console.error("Error updating card:", error);
    }
  };

  if (loading) return (
    <div className="flex items-center justify-center min-h-[400px]">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
    </div>
  );

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-display font-medium text-gray-900">AI Flashcards</h1>
          <p className="text-gray-500">Master concepts using spaced repetition</p>
        </div>
        <button 
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-xl hover:bg-primary-dark transition-all"
        >
          <Plus size={20} />
          Generate New Cards
        </button>
      </div>

      {cards.length > 0 ? (
        <div className="flex flex-col items-center">
          <div className="mb-4 text-sm font-medium text-gray-400">
            Card {currentIndex + 1} of {cards.length}
          </div>
          
          <div 
            className="relative w-full max-w-lg aspect-[3/2] cursor-pointer perspective-1000"
            onClick={() => setIsFlipped(!isFlipped)}
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={isFlipped ? 'back' : 'front'}
                initial={{ rotateY: isFlipped ? -90 : 90, opacity: 0 }}
                animate={{ rotateY: 0, opacity: 1 }}
                exit={{ rotateY: isFlipped ? 90 : -90, opacity: 0 }}
                transition={{ duration: 0.4 }}
                className={`absolute inset-0 w-full h-full rounded-[2.5rem] shadow-xl p-12 flex flex-col items-center justify-center text-center border-2 ${isFlipped ? 'bg-primary/5 border-primary/20' : 'bg-white border-gray-100'}`}
              >
                <div className="absolute top-6 left-6 flex items-center gap-2 text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                  <BookOpen size={12} />
                  {cards[currentIndex].topic}
                </div>
                
                <p className={`text-2xl font-medium leading-relaxed ${isFlipped ? 'text-gray-900' : 'text-gray-800'}`}>
                  {isFlipped ? cards[currentIndex].back : cards[currentIndex].front}
                </p>

                <div className="absolute bottom-6 text-xs text-gray-400">
                  Click to {isFlipped ? 'see question' : 'see answer'}
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          <div className="mt-12 flex items-center gap-6">
            <button 
              onClick={() => updateCardStrength('hard')}
              className="flex flex-col items-center gap-2 group"
            >
              <div className="w-14 h-14 rounded-full bg-red-50 text-red-500 flex items-center justify-center group-hover:bg-red-500 group-hover:text-white transition-all shadow-sm">
                <XCircle size={28} />
              </div>
              <span className="text-xs font-semibold text-gray-500 uppercase tracking-tighter">Again</span>
            </button>

            <button 
              onClick={() => updateCardStrength('medium')}
              className="flex flex-col items-center gap-2 group"
            >
              <div className="w-14 h-14 rounded-full bg-amber-50 text-amber-500 flex items-center justify-center group-hover:bg-amber-500 group-hover:text-white transition-all shadow-sm">
                <RotateCcw size={28} />
              </div>
              <span className="text-xs font-semibold text-gray-500 uppercase tracking-tighter">Hard</span>
            </button>

            <button 
              onClick={() => updateCardStrength('easy')}
              className="flex flex-col items-center gap-2 group"
            >
              <div className="w-14 h-14 rounded-full bg-emerald-50 text-emerald-500 flex items-center justify-center group-hover:bg-emerald-500 group-hover:text-white transition-all shadow-sm">
                <CheckCircle2 size={28} />
              </div>
              <span className="text-xs font-semibold text-gray-500 uppercase tracking-tighter">Easy</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="text-center py-20 bg-gray-50 rounded-[3rem] border-2 border-dashed border-gray-200">
          <div className="w-16 h-16 bg-gray-200 rounded-full flex items-center justify-center mx-auto mb-6">
            <BrainCircuit size={32} className="text-gray-400" />
          </div>
          <h2 className="text-xl font-bold text-gray-900 mb-2">No flashcards yet</h2>
          <p className="text-gray-500 mb-8">Generate flashcards from any topic to start mastering it.</p>
          <button 
            onClick={() => setShowAddModal(true)}
            className="px-6 py-3 bg-primary text-white rounded-xl shadow-lg shadow-primary/20"
          >
            Create My First Deck
          </button>
        </div>
      )}

      {/* Generation Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/60 backdrop-blur-sm">
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white rounded-[2.5rem] p-8 max-w-md w-full shadow-2xl"
          >
            <div className="flex items-center gap-3 mb-6">
              <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center text-primary">
                <Sparkles size={24} />
              </div>
              <h2 className="text-2xl font-bold">Smart Generator</h2>
            </div>
            
            <p className="text-gray-500 mb-6">Enter a topic or concept, and our AI will create a optimized set of flashcards for you.</p>
            
            <input 
              type="text"
              value={newTopic}
              onChange={(e) => setNewTopic(e.target.value)}
              placeholder="e.g. Photosynthesis, Quantum Entanglement..."
              className="w-full bg-gray-50 border border-gray-100 rounded-2xl px-6 py-4 mb-6 focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all"
            />

            <div className="flex gap-4">
              <button 
                onClick={() => setShowAddModal(false)}
                className="flex-1 px-6 py-4 bg-gray-100 text-gray-600 rounded-2xl font-semibold hover:bg-gray-200 transition-all"
              >
                Cancel
              </button>
              <button 
                disabled={isGenerating || !newTopic.trim()}
                onClick={handleGenerateCards}
                className="flex-1 px-6 py-4 bg-primary text-white rounded-2xl font-semibold shadow-lg shadow-primary/20 flex items-center justify-center gap-2 hover:bg-primary-dark transition-all disabled:opacity-50"
              >
                {isGenerating ? (
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <>
                    <Zap size={18} />
                    Generate
                  </>
                )}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
};

export default FlashcardsPage;

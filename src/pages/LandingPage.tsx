import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { FileUp, Sparkles, BrainCircuit, Rocket, FileCheck, LayoutDashboard } from 'lucide-react';
import { geminiService } from '../services/geminiService';
import { useAuth } from '../lib/AuthContext';

const LandingPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.type !== 'application/pdf') {
      setError("Please upload a PDF file.");
      return;
    }

    setIsUploading(true);
    setError(null);
    setUploadProgress(10);

    try {
      // 1. Upload & Parse PDF on Backend
      setUploadProgress(30);
      const uploadRes = await geminiService.uploadPDF(file);
      
      if (uploadRes.error) {
        throw new Error(uploadRes.error);
      }

      // 2. Initial processing (Summary/Questions)
      setUploadProgress(60);
      const processRes = await geminiService.processPDFContent(uploadRes.text);
      
      setUploadProgress(100);
      
      // 3. Store in local storage for the session (or pass via state)
      setTimeout(() => {
        navigate('/learn', { 
          state: { 
            pdfData: {
              ...processRes,
              text: uploadRes.text,
              filename: uploadRes.filename
            }
          } 
        });
      }, 500);

    } catch (err: any) {
      console.error("Upload process failed:", err);
      setError(err.message || "Failed to process PDF. Make sure it's not encrypted or too large.");
      setIsUploading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white flex flex-col items-center justify-center p-6 bg-radial-[at_50%_50%] from-blue-50/50 via-transparent to-transparent">
      
      {/* Decorative Elements */}
      <div className="absolute top-0 right-0 w-96 h-96 bg-primary/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
      <div className="absolute bottom-0 left-0 w-96 h-96 bg-primary/5 rounded-full blur-3xl translate-y-1/2 -translate-x-1/2" />

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-3xl w-full text-center relative z-10"
      >
        <div className="flex justify-center gap-4 mb-8">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-primary/5 text-primary rounded-full text-xs font-bold uppercase tracking-widest border border-primary/10">
            <Sparkles size={14} className="text-blue-500" /> AI Powered Active Recall
          </div>
          {user && (
            <button 
              onClick={() => navigate('/dashboard')}
              className="inline-flex items-center gap-2 px-4 py-2 bg-gray-900 text-white rounded-full text-xs font-bold uppercase tracking-widest hover:bg-black transition-all shadow-lg shadow-gray-900/10"
            >
              <LayoutDashboard size={14} /> My Dashboard
            </button>
          )}
        </div>
        
        <h1 className="text-5xl md:text-7xl font-display font-medium text-gray-900 mb-6 tracking-tight">
          Turn your PDFs into <span className="text-primary italic">Knowledge.</span>
        </h1>
        
        <p className="text-xl text-gray-500 mb-12 max-w-xl mx-auto leading-relaxed">
          Upload textbook chapters, research papers, or notes. Our AI analyzes the core concepts and guides you through deep mastery.
        </p>

        <div className="relative max-w-lg mx-auto">
          <AnimatePresence mode="wait">
            {!isUploading ? (
              <motion.div key="upload-container" className="space-y-4">
                <motion.label 
                  key="upload-box"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="group block"
                >
                  <div className="border-2 border-dashed border-gray-200 rounded-[3rem] p-16 bg-gray-50/50 hover:bg-white hover:border-primary/20 hover:shadow-2xl hover:shadow-primary/5 transition-all cursor-pointer relative overflow-hidden">
                    <div className="absolute inset-0 bg-white opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
                    
                    <div className="relative z-10">
                      <div className="w-20 h-20 bg-white rounded-3xl shadow-xl flex items-center justify-center text-primary mx-auto mb-6 group-hover:scale-110 group-hover:rotate-3 transition-all duration-500">
                        <FileUp size={40} strokeWidth={1.5} />
                      </div>
                      <div className="text-xl font-bold text-gray-900 mb-2">Drop your PDF here</div>
                      <p className="text-gray-400">or click to browse your files</p>
                    </div>
                  </div>
                  <input 
                    type="file" 
                    className="hidden" 
                    accept=".pdf" 
                    onChange={handleFileUpload}
                    disabled={isUploading}
                  />
                </motion.label>
                
                <div className="flex items-center gap-4 py-4">
                  <div className="flex-1 h-px bg-gray-100" />
                  <span className="text-[10px] font-black text-gray-300 uppercase tracking-widest">OR</span>
                  <div className="flex-1 h-px bg-gray-100" />
                </div>

                <button 
                  onClick={() => {
                    navigate('/learn', { 
                      state: { 
                        pdfData: {
                          filename: "Quantum_Physics_Intro.pdf",
                          text: "Quantum mechanics is a fundamental theory in physics that provides a description of the physical properties of nature at the scale of atoms and subatomic particles...",
                          summary: "This document covers the foundations of quantum mechanics, including wave-particle duality, the uncertainty principle, and the Schrodinger equation. It explains how particles at small scales behave like waves and how observation affects state.",
                          topics: ["Wave-Particle Duality", "Heisenberg Uncertainty Principle", "Schrödinger Equation", "Quantum Superposition"],
                          studyQuestions: [
                            "Explain the concept of wave-particle duality and how it applies to electrons.",
                            "What does the Heisenberg Uncertainty Principle state about velocity and position?",
                            "How does the Schrödinger wave function describe a particle's state?",
                            "What is quantum entanglement and why is it referred to as 'spooky action at a distance'?"
                          ],
                          keyTerms: [
                            { term: "Superposition", definition: "A principle of quantum mechanics where a physical system exists in all possible states simultaneously until it is measured." },
                            { term: "Entanglement", definition: "A phenomenon where two particles become linked such that the state of one instantly influences the other, regardless of distance." },
                            { term: "Wave Function", definition: "A mathematical description of the quantum state of an isolated system." }
                          ]
                        }
                      } 
                    });
                  }}
                  className="w-full py-4 bg-white border border-gray-200 rounded-2xl text-gray-600 font-bold text-sm hover:border-primary/20 hover:text-primary hover:bg-primary/5 transition-all flex items-center justify-center gap-2"
                >
                  <Sparkles size={16} /> Try with Demo Content (Quantum Physics)
                </button>
              </motion.div>
            ) : (
              <motion.div 
                key="processing-box"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="border-2 border-primary/10 bg-white rounded-[3rem] p-16 shadow-2xl shadow-primary/10 text-center"
              >
                <div className="relative w-24 h-24 mx-auto mb-8">
                  <motion.div 
                    animate={{ rotate: 360 }}
                    transition={{ duration: 10, repeat: Infinity, ease: 'linear' }}
                    className="absolute inset-0 rounded-full border-4 border-primary/10 border-t-primary"
                  />
                  <div className="absolute inset-0 flex items-center justify-center text-primary">
                    <BrainCircuit size={40} />
                  </div>
                </div>

                <h3 className="text-2xl font-display font-medium text-gray-900 mb-2">
                  {uploadProgress < 40 ? 'Uploading content...' : uploadProgress < 80 ? 'Analyzing concepts...' : 'Synthesizing quizzes...'}
                </h3>
                <p className="text-gray-400 mb-8">This takes about 20-30 seconds for deep analysis.</p>

                <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${uploadProgress}%` }}
                    className="h-full bg-primary"
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {error && (
            <motion.p 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-red-500 mt-6 font-medium text-sm"
            >
              {error}
            </motion.p>
          )}
        </div>

        <div className="mt-24 grid grid-cols-1 md:grid-cols-3 gap-8">
          <FeatureCard icon={BrainCircuit} title="Deep Recall" desc="AI generates conceptual questions that force you to explain ideas, not just recognize them." />
          <FeatureCard icon={Sparkles} title="Adaptive Feedack" desc="Get instant, detailed evaluation on every answer with scores and missing concept identification." />
          <FeatureCard icon={Rocket} title="Grounding" desc="All AI sessions are strictly grounded in your provided material, ensuring accuracy." />
        </div>
      </motion.div>
    </div>
  );
};

const FeatureCard: React.FC<{ icon: any, title: string, desc: string }> = ({ icon: Icon, title, desc }) => (
  <div className="text-center p-8 bg-white/50 rounded-3xl border border-gray-100 backdrop-blur-sm">
    <div className="w-12 h-12 bg-primary/10 text-primary rounded-2xl flex items-center justify-center mx-auto mb-6">
      <Icon size={24} />
    </div>
    <h3 className="text-lg font-bold mb-3">{title}</h3>
    <p className="text-gray-500 text-sm leading-relaxed">{desc}</p>
  </div>
);

export default LandingPage;

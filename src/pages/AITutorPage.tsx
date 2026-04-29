import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../lib/AuthContext';
import { geminiService } from '../services/geminiService';
import { motion, AnimatePresence } from 'motion/react';
import { Send, User, Bot, Sparkles, Trash2, MessageSquare, Mic, MicOff, Volume2, VolumeX } from 'lucide-react';
import ReactMarkdown from 'react-markdown';

const AITutorPage: React.FC = () => {
  const { user, profile } = useAuth();
  const [messages, setMessages] = useState<any[]>([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [useVoice, setUseVoice] = useState(true);
  const [autoListen, setAutoListen] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    // Initialize speech recognition
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;
      recognitionRef.current.lang = 'en-US';

      recognitionRef.current.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setInput(transcript);
        setIsListening(false);
        // Automatically send if voice is the focus
        handleSendVoice(transcript);
      };

      recognitionRef.current.onerror = (event: any) => {
        console.error('Speech recognition error:', event.error);
        setIsListening(false);
      };

      recognitionRef.current.onend = () => {
        setIsListening(false);
      };
    }
  }, []);

  const speak = (text: string) => {
    if (!useVoice) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text.replace(/[*#]/g, '')); // Clean markdown
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => {
      setIsSpeaking(false);
      if (autoListen) {
        setTimeout(() => toggleListening(), 500);
      }
    };
    window.speechSynthesis.speak(utterance);
  };

  const toggleListening = () => {
    if (isListening) {
      recognitionRef.current?.stop();
    } else {
      window.speechSynthesis.cancel();
      recognitionRef.current?.start();
      setIsListening(true);
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  const handleSendVoice = async (voiceInput: string) => {
    if (!voiceInput.trim() || isTyping) return;
    performChat(voiceInput);
  };

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || isTyping) return;
    const textInput = input;
    setInput('');
    performChat(textInput);
  };

  const performChat = async (text: string) => {
    const userMessage = { role: 'user', content: text };
    setMessages(prev => [...prev, userMessage]);
    setIsTyping(true);

    try {
      const response = await geminiService.tutorChat(
        text,
        `Student info: ${JSON.stringify(profile)}`,
        messages
      );
      setMessages(prev => [...prev, { role: 'model', content: response }]);
      speak(response);
    } catch (err) {
      console.error(err);
      setMessages(prev => [...prev, { role: 'model', content: "I'm sorry, I encountered an error. Please try again." }]);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto h-[calc(100vh-64px)] flex flex-col p-4">
      <div className="flex items-center justify-between mb-4 mt-4">
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-2xl flex items-center justify-center text-white shadow-lg transition-all duration-500 ${isSpeaking ? 'bg-accent animate-pulse shadow-accent/40' : 'bg-primary shadow-primary/20'}`}>
            <Bot size={24} />
          </div>
          <div>
            <h1 className="text-xl font-bold text-gray-900">AI Personal Tutor</h1>
            <p className="text-xs text-gray-500 font-medium flex items-center gap-1">
              <Sparkles size={10} className="text-accent" /> {isSpeaking ? 'Speaking...' : 'Powered by Gemini'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button 
            onClick={() => setAutoListen(!autoListen)}
            className={`px-3 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${autoListen ? 'bg-primary/10 text-primary' : 'bg-gray-100 text-gray-400'}`}
            title="Auto-listen after AI speaks"
          >
            {autoListen ? 'Conversational Mode ON' : 'Conversational Mode OFF'}
          </button>
          <button 
            onClick={() => setUseVoice(!useVoice)}
            className={`p-2 rounded-xl transition-all ${useVoice ? 'bg-accent/10 text-accent' : 'bg-gray-100 text-gray-400'}`}
            title={useVoice ? "Mute AI" : "Unmute AI"}
          >
            {useVoice ? <Volume2 size={20} /> : <VolumeX size={20} />}
          </button>
          <button 
            onClick={() => setMessages([])}
            className="p-2 text-gray-400 hover:text-red-500 transition-colors"
            title="Clear chat"
          >
            <Trash2 size={20} />
          </button>
        </div>
      </div>

      <div className="flex-grow overflow-y-auto space-y-6 pr-2 mb-4">
        {messages.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center text-center">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={toggleListening}
              className={`w-32 h-32 rounded-full flex items-center justify-center shadow-2xl mb-8 transition-all duration-500 ${isListening ? 'bg-red-500 text-white animate-bounce shadow-red-200' : 'bg-primary text-white shadow-primary/20'}`}
            >
              {isListening ? <MicOff size={48} /> : <Mic size={48} />}
            </motion.button>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Tap to talk</h2>
            <p className="max-w-xs text-gray-500">I am your AI tutor. Ask me anything using your voice for a more natural learning experience.</p>
          </div>
        )}
        
        {messages.map((msg, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div className={`flex gap-3 max-w-[85%] ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
              <div className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 ${msg.role === 'user' ? 'bg-primary text-white' : 'bg-white shadow-sm border border-gray-100 text-gray-600'}`}>
                {msg.role === 'user' ? <User size={16} /> : <Bot size={16} />}
              </div>
              <div className={`p-4 rounded-2xl text-sm leading-relaxed ${
                msg.role === 'user' 
                  ? 'bg-primary text-white rounded-tr-none' 
                  : 'bg-white shadow-sm border border-gray-100 text-gray-800 rounded-tl-none markdown-body'
              }`}>
                <ReactMarkdown>{msg.content}</ReactMarkdown>
                {msg.role === 'model' && (
                  <button 
                    onClick={() => speak(msg.content)}
                    className="mt-2 text-primary p-1 hover:bg-primary/10 rounded-lg transition-colors flex items-center gap-1 text-[10px] uppercase font-bold"
                  >
                    <Volume2 size={12} /> Read aloud
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        ))}
        {isTyping && (
          <div className="flex justify-start">
            <div className="flex gap-3 max-w-[85%] flex-row">
              <div className="w-8 h-8 rounded-xl bg-white shadow-sm border border-gray-100 text-gray-600 flex items-center justify-center flex-shrink-0">
                <Bot size={16} />
              </div>
              <div className="p-4 rounded-2xl bg-white shadow-sm border border-gray-100 rounded-tl-none">
                <div className="flex gap-1">
                  <motion.div animate={{ opacity: [0.4, 1, 0.4] }} transition={{ repeat: Infinity, duration: 1.5 }} className="w-1.5 h-1.5 bg-gray-400 rounded-full" />
                  <motion.div animate={{ opacity: [0.4, 1, 0.4] }} transition={{ repeat: Infinity, duration: 1.5, delay: 0.2 }} className="w-1.5 h-1.5 bg-gray-400 rounded-full" />
                  <motion.div animate={{ opacity: [0.4, 1, 0.4] }} transition={{ repeat: Infinity, duration: 1.5, delay: 0.4 }} className="w-1.5 h-1.5 bg-gray-400 rounded-full" />
                </div>
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="flex gap-2 items-center mb-4">
        <form onSubmit={handleSend} className="relative flex-grow">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type your question..."
            className="w-full p-4 pr-12 rounded-2xl bg-white border border-gray-200 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all shadow-sm"
          />
          <button
            type="submit"
            disabled={!input.trim() || isTyping}
            className="absolute right-2 top-2 p-2 bg-primary text-white rounded-xl disabled:opacity-50 disabled:scale-100 active:scale-90 transition-all shadow-md"
          >
            <Send size={20} />
          </button>
        </form>
        <button
          onClick={toggleListening}
          className={`p-4 rounded-2xl shadow-lg transition-all active:scale-95 ${isListening ? 'bg-red-500 text-white animate-pulse' : 'bg-accent text-white shadow-accent/20'}`}
        >
          {isListening ? <MicOff size={24} /> : <Mic size={24} />}
        </button>
      </div>
    </div>
  );
};

export default AITutorPage;

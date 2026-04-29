import React, { useState, useEffect } from 'react';
import { useAuth } from '../lib/AuthContext';
import { db } from '../lib/firebase';
import { collection, query, where, getDocs, limit } from 'firebase/firestore';
import { motion } from 'motion/react';
import { BarChart, PieChart, TrendingUp, Calendar, Zap, AlertCircle, BrainCircuit, CheckCircle, ListPlus, Lightbulb, RefreshCcw } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart as ReBarChart, Bar, Cell } from 'recharts';
import { geminiService } from '../services/geminiService';

const data = [
  { name: 'Mon', hours: 2 },
  { name: 'Tue', hours: 4 },
  { name: 'Wed', hours: 3 },
  { name: 'Thu', hours: 5 },
  { name: 'Fri', hours: 2.5 },
  { name: 'Sat', hours: 6 },
  { name: 'Sun', hours: 4.5 },
];

const subjectData = [
  { name: 'Math', mastery: 85, color: '#3b82f6' },
  { name: 'Physics', mastery: 62, color: '#f59e0b' },
  { name: 'Code', mastery: 94, color: '#10b981' },
  { name: 'Bio', mastery: 70, color: '#ec4899' },
];

const AnalyticsPage: React.FC = () => {
  const { user } = useAuth();
  const [aiAnalysis, setAiAnalysis] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      fetchAnalysis();
    }
  }, [user]);

  const fetchAnalysis = async () => {
    setLoading(true);
    try {
      // Gather some performance data context
      const flashcardsQ = query(collection(db, 'flashcards'), where('userId', '==', user?.uid), limit(50));
      const recallsQ = query(collection(db, 'recall_attempts'), where('userId', '==', user?.uid), limit(10));
      
      const [flashcardsSnap, recallsSnap] = await Promise.all([getDocs(flashcardsQ), getDocs(recallsQ)]);
      
      const cards = flashcardsSnap.docs.map(doc => doc.data());
      const recalls = recallsSnap.docs.map(doc => doc.data());
      
      const performanceContext = [
        ...cards.map(c => `Flashcard ${c.topic}: Memory Strength ${c.memoryStrength}%`),
        ...recalls.map(r => `Recall Question ${r.question}: Score ${r.score}%`)
      ];

      if (performanceContext.length > 0) {
        const analysis = await geminiService.identifyWeakAreas(performanceContext);
        setAiAnalysis(analysis);
      } else {
        // Default analysis for new users
        setAiAnalysis({
          weakTopics: ["Onboarding complete"],
          recommendations: ["Start with a PDF upload or follow the recommended learning path."],
          summary: "Explore the platform by uploading your first document or trying out a sample quiz."
        });
      }
    } catch (error) {
           console.error("Error fetching analysis:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-10 gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Learning Analytics</h1>
          <p className="text-gray-500">Insights into your performance and pace, powered by machine learning.</p>
        </div>
        <div className="flex gap-2 bg-gray-100 p-1 rounded-xl">
          <button 
            onClick={fetchAnalysis}
            className="px-4 py-2 text-sm font-semibold rounded-lg bg-white shadow-sm hover:bg-gray-50 transition-all flex items-center gap-2"
          >
            <RefreshCcw size={14} className={loading ? 'animate-spin' : ''} />
            Refresh
          </button>
          <button className="px-4 py-2 text-sm font-semibold rounded-lg text-gray-500">Weekly</button>
          <button className="px-4 py-2 text-sm font-semibold rounded-lg text-gray-500">Monthly</button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {[
          { label: 'Total Hours', value: '27.5', icon: Calendar, color: 'text-blue-500', bg: 'bg-blue-50' },
          { label: 'Avg Mastery', value: '78%', icon: TrendingUp, color: 'text-green-500', bg: 'bg-green-50' },
          { label: 'Active Streak', value: '12 Days', icon: Zap, color: 'text-orange-500', bg: 'bg-orange-50' },
          { label: 'Weak Topics', value: aiAnalysis?.weakTopics?.length || 0, icon: AlertCircle, color: 'text-red-500', bg: 'bg-red-50' },
        ].map((stat, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="p-6 rounded-3xl bg-white border border-gray-100 shadow-sm"
          >
            <div className={`${stat.bg} ${stat.color} w-10 h-10 rounded-xl flex items-center justify-center mb-4`}>
              <stat.icon size={20} />
            </div>
            <div className="text-2xl font-bold text-gray-900">{stat.value}</div>
            <div className="text-sm font-medium text-gray-500">{stat.label}</div>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
        {/* Learning Activity Chart */}
        <div className="p-8 rounded-3xl bg-white border border-gray-100 shadow-sm">
          <h3 className="text-lg font-bold mb-6 flex items-center gap-2">
            <Calendar size={18} className="text-blue-500" />
            Learning Activity (Hours)
          </h3>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data}>
                <defs>
                  <linearGradient id="colorHours" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.1}/>
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#9CA3AF' }} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#9CA3AF' }} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#111827', borderRadius: '12px', border: 'none', color: '#fff' }}
                  itemStyle={{ color: '#fff' }}
                  cursor={{ stroke: '#3b82f6', strokeWidth: 2 }}
                />
                <Area type="monotone" dataKey="hours" stroke="#3b82f6" strokeWidth={3} fillOpacity={1} fill="url(#colorHours)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Mastery by Subject */}
        <div className="p-8 rounded-3xl bg-white border border-gray-100 shadow-sm">
          <h3 className="text-lg font-bold mb-6 flex items-center gap-2">
            <TrendingUp size={18} className="text-orange-500" />
            Subject Mastery (%)
          </h3>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ReBarChart data={subjectData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#9CA3AF' }} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#9CA3AF' }} domain={[0, 100]} />
                <Tooltip 
                  cursor={{ fill: '#F3F4F6' }}
                  contentStyle={{ backgroundColor: '#111827', borderRadius: '12px', border: 'none', color: '#fff' }}
                />
                <Bar dataKey="mastery" radius={[5, 5, 0, 0]} barSize={40}>
                  {subjectData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </ReBarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* AI Performance Analysis */}
      <div className="p-8 rounded-3xl bg-gray-900 text-white shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-primary/20 rounded-full blur-[100px] -mr-32 -mt-32" />
        <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
          <BrainCircuit size={22} className="text-primary" />
          AI Performance Analysis
        </h3>
        
        {loading ? (
          <div className="py-20 flex justify-center">
            <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 relative">
            <div className="space-y-6">
              <div className="flex gap-4">
                <div className="w-12 h-12 rounded-2xl bg-orange-500/20 flex items-center justify-center flex-shrink-0">
                  <AlertCircle className="text-orange-400" />
                </div>
                <div>
                  <h4 className="font-bold text-lg mb-1">Identified Focus Areas</h4>
                  <div className="flex flex-wrap gap-2 mt-3">
                    {aiAnalysis?.weakTopics?.map((topic: string, i: number) => (
                      <span key={i} className="px-3 py-1 bg-white/10 rounded-full text-xs font-semibold text-orange-200 border border-orange-500/30">
                        {topic}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
              <div className="flex gap-4">
                <div className="w-12 h-12 rounded-2xl bg-primary/20 flex items-center justify-center flex-shrink-0">
                  <Lightbulb className="text-primary" />
                </div>
                <div>
                  <h4 className="font-bold text-lg mb-1">Recommended for You</h4>
                  <ul className="space-y-2 mt-3">
                    {aiAnalysis?.recommendations?.map((rec: string, i: number) => (
                      <li key={i} className="text-gray-400 text-sm leading-relaxed flex items-start gap-2">
                        <div className="w-1 h-1 rounded-full bg-primary mt-2 shrink-0" />
                        {rec}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
            <div className="bg-white/5 border border-white/10 rounded-3xl p-8 flex flex-col justify-between">
              <div>
                <div className="text-xs font-bold text-primary uppercase tracking-wider mb-2">Strategy Overview</div>
                <p className="text-gray-300 leading-relaxed italic text-lg">
                  "{aiAnalysis?.summary || "Let's gather more data to personalize your learning strategy."}"
                </p>
              </div>
              <div className="mt-8 flex items-center gap-4 pt-6 border-t border-white/10">
                <div className="w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center text-primary font-bold">
                  AI
                </div>
                <div className="text-xs text-gray-500 font-medium">Deep analysis updated just now</div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AnalyticsPage;

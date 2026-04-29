import React, { useEffect, useState } from 'react';
import { useAuth } from '../lib/AuthContext';
import { collection, query, where, getDocs, limit } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { motion } from 'motion/react';
import { Play, CheckCircle, Clock, TrendingUp, ArrowRight, BookOpen, Rocket, BrainCircuit, Zap, FileText } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const QuickActionCard: React.FC<{ icon: any, title: string, desc: string, color: string, onClick: () => void }> = ({ icon: Icon, title, desc, color, onClick }) => (
  <motion.button
    whileHover={{ y: -4 }}
    whileTap={{ scale: 0.98 }}
    onClick={onClick}
    className="flex items-center gap-4 p-5 rounded-[2rem] bg-white border border-gray-100 shadow-sm hover:shadow-lg transition-all text-left"
  >
    <div className={`w-12 h-12 ${color} rounded-2xl flex items-center justify-center text-white shrink-0`}>
      <Icon size={24} />
    </div>
    <div>
      <h3 className="font-bold text-gray-900">{title}</h3>
      <p className="text-xs text-gray-500">{desc}</p>
    </div>
  </motion.button>
);

interface DashboardProps {
  // onNavigate is kept for compatibility if needed, but we use navigate internally
  onNavigate?: (page: string, params?: any) => void;
}

const Dashboard: React.FC<DashboardProps> = () => {
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const [recentProgress, setRecentProgress] = useState<any[]>([]);
  const [recommendations, setRecommendations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      if (!user) return;
      
      try {
        // Fetch recent progress
        const q = query(
          collection(db, 'progress'),
          where('userId', '==', user.uid),
          limit(3)
        );
        const snapshot = await getDocs(q);
        const progressData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setRecentProgress(progressData);

        // Mock recommendations for now
        setRecommendations([
          { id: 'math-101', title: 'Calculus Fundamentals', subject: 'Math', level: 'Intermediate' },
          { id: 'prog-1', title: 'React Performance Patterns', subject: 'Programming', level: 'Advanced' },
          { id: 'sci-2', title: 'Quantum Mechanics Basics', subject: 'Science', level: 'Beginner' }
        ]);
      } catch (err) {
        console.error("Error fetching dashboard data:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [user]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12">
      <div className="mb-10">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Welcome back, {profile?.displayName?.split(' ')[0] || 'Learner'} 👋</h1>
        <p className="text-gray-500">Your learning engine is optimized and ready. {recentProgress.length > 0 ? "Pick up where you left off." : "Start your first lesson today."}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
        <QuickActionCard 
          icon={Zap}
          title="Active Recall"
          desc="Review your flashcards"
          color="bg-amber-500"
          onClick={() => navigate('/flashcards')}
        />
        <QuickActionCard 
          icon={FileText}
          title="PDF Library"
          desc="Learn from documents"
          color="bg-primary"
          onClick={() => navigate('/')}
        />
        <QuickActionCard 
          icon={BrainCircuit}
          title="AI Tutor"
          desc="Persona tutor sessions"
          color="bg-accent"
          onClick={() => navigate('/tutor')}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Content Area */}
        <div className="lg:col-span-2 space-y-8">
          {/* Recent Learning */}
          <section>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold flex items-center gap-2">
                <Play size={20} className="text-primary" />
                Continue Learning
              </h2>
              <button 
                onClick={() => navigate('/courses')}
                className="text-primary text-sm font-semibold hover:underline"
              >
                View all courses
              </button>
            </div>
            
            {recentProgress.length > 0 ? (
              <div className="grid grid-cols-1 gap-4">
                {recentProgress.map((item: any) => (
                  <motion.div
                    key={item.id}
                    whileHover={{ x: 5 }}
                    className="p-5 rounded-2xl bg-white border border-gray-100 shadow-sm flex items-center justify-between group cursor-pointer"
                    onClick={() => navigate('/lesson', { state: { courseId: item.courseId, lessonId: item.lessonId } })}
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
                        <BookOpen size={24} />
                      </div>
                      <div>
                        <h3 className="font-bold text-gray-900 group-hover:text-primary transition-colors">{item.courseTitle || 'Quantum Physics'}</h3>
                        <p className="text-sm text-gray-500">Last accessed: {new Date(item.lastAccessed).toLocaleDateString()}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-8">
                      <div className="hidden sm:block text-right">
                        <div className="text-sm font-semibold">{item.score || 85}% Mastery</div>
                        <div className="w-24 h-1.5 bg-gray-100 rounded-full mt-1">
                          <div className="bg-primary h-full rounded-full" style={{ width: `${item.score || 85}%` }} />
                        </div>
                      </div>
                      <ArrowRight size={20} className="text-gray-300 group-hover:text-primary transition-colors" />
                    </div>
                  </motion.div>
                ))}
              </div>
            ) : (
              <div className="p-10 rounded-3xl bg-primary/5 border border-dashed border-primary/20 text-center">
                <div className="bg-primary/10 w-16 h-16 rounded-2xl flex items-center justify-center text-primary mx-auto mb-4">
                  <Rocket size={32} />
                </div>
                <h3 className="text-lg font-bold mb-2">No active courses yet</h3>
                <p className="text-gray-500 max-w-xs mx-auto mb-6">Discovery premium courses tailored by AI for your specific learning goals.</p>
                <button 
                  onClick={() => navigate('/courses')}
                  className="px-6 py-3 bg-primary text-white rounded-xl font-semibold shadow-md active:scale-95 transition-all"
                >
                  Explore Courses
                </button>
              </div>
            )}
          </section>

          {/* AI Recommendations */}
          <section>
            <h2 className="text-xl font-bold flex items-center gap-2 mb-4">
              <BrainCircuit size={20} className="text-accent" />
              Recommended for You
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {recommendations.map((course: any) => (
                <motion.div
                  key={course.id}
                  whileHover={{ y: -5 }}
                  className="p-6 rounded-3xl bg-white border border-gray-100 shadow-sm hover:shadow-lg transition-all cursor-pointer group"
                  onClick={() => navigate('/courses')}
                >
                  <div className="text-xs font-bold text-primary uppercase tracking-wider mb-2">{course.subject}</div>
                  <h3 className="text-lg font-bold mb-4 group-hover:text-primary transition-colors">{course.title}</h3>
                  <div className="flex items-center justify-between text-sm text-gray-500">
                    <span className="flex items-center gap-1"><TrendingUp size={14} /> {course.level}</span>
                    <span className="bg-gray-100 px-2 py-1 rounded-lg">AI Generated</span>
                  </div>
                </motion.div>
              ))}
            </div>
          </section>
        </div>

        {/* Sidebar / Stats */}
        <div className="space-y-8">
          <div className="p-8 rounded-3xl bg-gray-900 text-white shadow-xl overflow-hidden relative">
            <div className="absolute top-0 right-0 -mr-8 -mt-8 w-32 h-32 bg-primary/20 rounded-full blur-3xl" />
            <h3 className="text-lg font-bold mb-6 flex items-center gap-2">
              <TrendingUp size={20} />
              Learning Velocity
            </h3>
            <div className="space-y-6">
              <div>
                <div className="flex justify-between text-sm mb-2 text-gray-400 font-medium">
                  <span>Weekly Goal</span>
                  <span>75%</span>
                </div>
                <div className="w-full h-2 bg-white/10 rounded-full">
                  <div className="bg-primary h-full rounded-full" style={{ width: '75%' }} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4 pt-4">
                <div className="p-4 rounded-2xl bg-white/5 border border-white/10">
                  <div className="text-2xl font-bold">12</div>
                  <div className="text-xs text-gray-400">Hours spent</div>
                </div>
                <div className="p-4 rounded-2xl bg-white/5 border border-white/10">
                  <div className="text-2xl font-bold">4</div>
                  <div className="text-xs text-gray-400">Lessons completed</div>
                </div>
              </div>
            </div>
            <button 
              onClick={() => navigate('/analytics')}
              className="w-full mt-8 py-3 bg-white/10 hover:bg-white/20 rounded-xl text-sm font-semibold transition-colors"
            >
              Full Analytics
            </button>
          </div>

          <div className="p-6 rounded-3xl bg-white border border-gray-100 shadow-sm">
            <h3 className="font-bold flex items-center gap-2 mb-4">
              <BrainCircuit size={18} className="text-primary" />
              AI Tutor Insights
            </h3>
            <div className="space-y-4">
              <div className="bg-blue-50 p-4 rounded-2xl text-sm text-blue-700 leading-relaxed">
                "You've shown significant improvement in <strong>Calculus</strong> this week. Focus on integration by parts next."
              </div>
              <div className="bg-orange-50 p-4 rounded-2xl text-sm text-orange-700 leading-relaxed">
                "We noticed you struggle with visual diagrams. I'll provide more textual analogies tomorrow."
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;

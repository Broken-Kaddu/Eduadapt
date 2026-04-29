import React, { useState, useEffect } from 'react';
import { collection, query, getDocs, addDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { motion } from 'motion/react';
import { Book, Plus, ArrowRight, BookOpen, Clock, Tag, Search } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface CourseListProps {
  onNavigate?: (page: string, params?: any) => void;
}

const CourseList: React.FC<CourseListProps> = () => {
  const navigate = useNavigate();
  const [courses, setCourses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    const fetchCourses = async () => {
      try {
        const q = query(collection(db, 'courses'));
        const snapshot = await getDocs(q);
        const courseData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        
        if (courseData.length === 0) {
          // Seed some courses if empty
          const seedCourses = [
            { title: 'Intro to Quantum Physics', subject: 'Science', level: 'Intermediate', description: 'Explore the strange world of particles and waves.' },
            { title: 'Mastering Modern React', subject: 'Programming', level: 'Advanced', description: 'Deep dive into hooks, patterns, and performance.' },
            { title: 'Philosophy of Mind', subject: 'Humanities', level: 'Beginner', description: 'What is consciousness? A modern exploration.' }
          ];
          for (const c of seedCourses) {
            const docRef = await addDoc(collection(db, 'courses'), c);
            courseData.push({ id: docRef.id, ...c });
          }
        }
        setCourses(courseData);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchCourses();
  }, []);

  const filteredCourses = courses.filter(c => 
    c.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
    c.subject.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 gap-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Explore Courses</h1>
          <p className="text-gray-500">Pick a subject and let AI personalize your learning path.</p>
        </div>
        <div className="relative w-full md:w-96">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
          <input 
            type="text" 
            placeholder="Search subjects, topics..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-12 pr-4 py-3 rounded-2xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all bg-white"
          />
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {[1,2,3].map(i => (
            <div key={i} className="h-64 bg-gray-100 rounded-3xl animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {filteredCourses.map((course) => (
            <motion.div
              key={course.id}
              whileHover={{ y: -8 }}
              className="group bg-white rounded-3xl border border-gray-100 shadow-sm hover:shadow-2xl transition-all overflow-hidden flex flex-col h-full"
            >
              <div className="h-40 bg-gray-900 relative">
                <img 
                  src={`https://picsum.photos/seed/${course.id}/600/400`} 
                  alt={course.title} 
                  className="w-full h-full object-cover opacity-60 group-hover:opacity-40 transition-opacity"
                  referrerPolicy="no-referrer"
                />
                <div className="absolute top-4 left-4">
                  <span className="px-3 py-1 rounded-full bg-white/20 backdrop-blur-md text-white text-xs font-bold uppercase tracking-wider">
                    {course.subject}
                  </span>
                </div>
              </div>
              <div className="p-8 flex-grow">
                <h3 className="text-xl font-bold text-gray-900 mb-3 group-hover:text-primary transition-colors line-clamp-2">
                  {course.title}
                </h3>
                <p className="text-gray-500 text-sm mb-6 line-clamp-3">
                  {course.description}
                </p>
                <div className="flex items-center gap-4 text-xs font-semibold text-gray-400 mb-8">
                  <span className="flex items-center gap-1"><Clock size={14} /> 12h</span>
                  <span className="flex items-center gap-1"><BookOpen size={14} /> 15 Lessons</span>
                  <span className="flex items-center gap-1"><Tag size={14} /> {course.level}</span>
                </div>
              </div>
              <div className="p-8 pt-0 mt-auto">
                <button 
                  onClick={() => navigate('/lesson', { state: { courseId: course.id, lessonId: 'first' } })}
                  className="w-full py-4 bg-gray-50 group-hover:bg-primary group-hover:text-white text-gray-900 rounded-2xl font-bold transition-all flex items-center justify-center gap-2"
                >
                  Start Course
                  <ArrowRight size={18} />
                </button>
              </div>
            </motion.div>
          ))}
          <motion.div
            whileHover={{ scale: 1.02 }}
            className="border-2 border-dashed border-gray-200 rounded-3xl flex flex-col items-center justify-center p-8 text-center bg-gray-50/50 hover:bg-gray-50 transition-all cursor-pointer min-h-[400px]"
          >
            <div className="w-16 h-16 rounded-2xl bg-gray-200 flex items-center justify-center text-gray-500 mb-4">
              <Plus size={32} />
            </div>
            <h3 className="font-bold text-gray-800 mb-2">Request AI Course</h3>
            <p className="text-sm text-gray-500 max-w-xs mb-6">Can't find what you're looking for? Let AI build a custom course for you.</p>
            <button className="text-primary font-bold hover:underline">Under Construction</button>
          </motion.div>
        </div>
      )}
    </div>
  );
};

export default CourseList;

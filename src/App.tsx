import React from 'react';
import { Routes, Route, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from './lib/AuthContext';
import { Navbar } from './components/Navbar';
import LandingPage from './pages/LandingPage';
import Dashboard from './pages/Dashboard';
import CourseList from './pages/CourseList';
import LessonPage from './pages/LessonPage';
import AITutorPage from './pages/AITutorPage';
import AnalyticsPage from './pages/AnalyticsPage';
import FlashcardsPage from './pages/FlashcardsPage';
import PDFLearningPage from './pages/PDFLearningPage';
import { motion, AnimatePresence } from 'motion/react';

const App: React.FC = () => {
  const { user, loading } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-white">
        <motion.div
          animate={{ scale: [1, 1.2, 1], rotate: [0, 180, 360] }}
          transition={{ duration: 2, repeat: Infinity }}
          className="w-12 h-12 bg-primary rounded-xl"
        />
      </div>
    );
  }

  // Hide navbar on landing page for complete immersion
  const showNavbar = location.pathname !== '/' && location.pathname !== '/learn';

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {showNavbar && (
        <Navbar onNavigate={(id) => navigate(`/${id}`)} currentPage={location.pathname.replace('/', '')} />
      )}
      <main className="flex-grow">
        <AnimatePresence mode="wait">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
          >
            <Routes location={location}>
              <Route path="/" element={<LandingPage />} />
              <Route path="/learn" element={<PDFLearningPage />} />
              <Route path="/dashboard" element={<Dashboard onNavigate={() => {}} />} />
              <Route path="/courses" element={<CourseList onNavigate={() => {}} />} />
              <Route path="/tutor" element={<AITutorPage />} />
              <Route path="/analytics" element={<AnalyticsPage />} />
              <Route path="/flashcards" element={<FlashcardsPage />} />
              <Route path="*" element={<LandingPage />} />
            </Routes>
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
};

export default App;

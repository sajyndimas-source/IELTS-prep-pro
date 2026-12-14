
import React from 'react';
import { MemoryRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import SpeakingLab from './pages/SpeakingLab';
import WritingCoach from './pages/WritingCoach';
import Auth from './pages/Auth';
import PracticeHub from './pages/PracticeHub';
import Features from './pages/Features';
import About from './pages/About';
import ReadingPractice from './pages/ReadingPractice';
import ListeningPractice from './pages/ListeningPractice';
import WritingPractice from './pages/WritingPractice';
import Progress from './pages/Progress';
import GrammarVocab from './pages/GrammarVocab';
import DiagnosticTest from './pages/DiagnosticTest';
import Account from './pages/Account';
import Settings from './pages/Settings';

const PrivateRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, authReady } = useApp();
  if (!authReady) {
    return <div className="min-h-[60vh] flex items-center justify-center text-4xl animate-pulse">⏳</div>;
  }
  if (!user) return <Navigate to="/auth" replace />;
  return <>{children}</>;
};

const AppRoutes = () => (
  <Layout>
    <Routes>
      <Route path="/" element={<Dashboard />} />
      <Route path="/auth" element={<Auth />} />
      <Route path="/features" element={<Features />} />
      <Route path="/about" element={<About />} />
      <Route path="/practice-hub" element={<PracticeHub />} />
      
      <Route path="/progress" element={<PrivateRoute><Progress /></PrivateRoute>} />
      <Route path="/account" element={<PrivateRoute><Account /></PrivateRoute>} />
      <Route path="/settings" element={<PrivateRoute><Settings /></PrivateRoute>} />
      <Route path="/grammar-vocab" element={<PrivateRoute><GrammarVocab /></PrivateRoute>} />
      <Route path="/diagnostic" element={<PrivateRoute><DiagnosticTest /></PrivateRoute>} />
      
      <Route path="/speaking" element={<PrivateRoute><SpeakingLab /></PrivateRoute>} />
      <Route path="/writing" element={<PrivateRoute><WritingCoach /></PrivateRoute>} />
      
      <Route path="/practice/reading" element={<PrivateRoute><ReadingPractice /></PrivateRoute>} />
      <Route path="/practice/listening" element={<PrivateRoute><ListeningPractice /></PrivateRoute>} />
      <Route path="/practice/writing" element={<PrivateRoute><WritingPractice /></PrivateRoute>} />
    </Routes>
  </Layout>
);

const App: React.FC = () => {
  return (
    <AppProvider>
      <Router>
        <AppRoutes />
      </Router>
    </AppProvider>
  );
};

export default App;

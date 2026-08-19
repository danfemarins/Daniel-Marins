import React, { useState, useEffect } from 'react';
import { ThemeProvider } from './contexts/ThemeContext';
import { LanguageProvider } from './contexts/LanguageContext';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { About } from './components/About';
import { Projects } from './components/Projects';
import { Services } from './components/Services';
import { Technologies } from './components/Technologies';
import { Contact } from './components/Contact';
import { Footer } from './components/Footer';
import { ScrollProgressBar } from './components/ScrollProgressBar';
import { CyberBackground } from './components/CyberBackground';
import { MatrixRainModal } from './components/MatrixRainModal';
import { SecurityScannerModal } from './components/SecurityScannerModal';
import { CursorEffect } from './components/CursorEffect';

function AppContent() {
  const [matrixOpen, setMatrixOpen] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Hotkey: Ctrl + Shift + K for Matrix Mode
      if (e.ctrlKey && e.shiftKey && (e.key === 'K' || e.key === 'k')) {
        e.preventDefault();
        setMatrixOpen(prev => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#07080c] text-slate-900 dark:text-slate-100 transition-colors duration-300 relative selection:bg-amber-500 selection:text-black">
      <ScrollProgressBar />
      <CyberBackground />
      <CursorEffect />
      <Header
        onOpenMatrix={() => setMatrixOpen(true)}
        onOpenScanner={() => setScannerOpen(true)}
      />
      <main className="relative z-10">
        <Hero
          onOpenMatrix={() => setMatrixOpen(true)}
          onOpenScanner={() => setScannerOpen(true)}
        />
        <About />
        <Projects />
        <Services />
        <Technologies />
        <Contact />
      </main>
      <Footer />

      <MatrixRainModal
        isOpen={matrixOpen}
        onClose={() => setMatrixOpen(false)}
      />
      <SecurityScannerModal
        isOpen={scannerOpen}
        onClose={() => setScannerOpen(false)}
      />
    </div>
  );
}

function App() {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <AppContent />
      </LanguageProvider>
    </ThemeProvider>
  );
}

export default App;
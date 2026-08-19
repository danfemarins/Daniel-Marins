import React from 'react';
import { useLanguage } from '../contexts/LanguageContext';

export const LanguageToggle: React.FC = () => {
  const { language, toggleLanguage } = useLanguage();

  return (
    <button
      onClick={toggleLanguage}
      className="relative px-3 py-2 rounded-lg bg-slate-200/80 dark:bg-white/10 backdrop-blur-sm border border-amber-500/30 hover:border-amber-500/60 transition-all duration-300 group shadow-sm dark:shadow-none"
      aria-label="Toggle language"
    >
      <div className="flex items-center space-x-1">
        <span className={`text-sm font-mono font-medium transition-all duration-300 ${
          language === 'pt' ? 'text-amber-600 dark:text-amber-500' : 'text-slate-600 dark:text-gray-500'
        }`}>
          PT
        </span>
        <span className="text-amber-500/40 font-mono">|</span>
        <span className={`text-sm font-mono font-medium transition-all duration-300 ${
          language === 'en' ? 'text-amber-600 dark:text-amber-500' : 'text-slate-600 dark:text-gray-500'
        }`}>
          EN
        </span>
      </div>
      <div className="absolute inset-0 rounded-lg bg-amber-500/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
    </button>
  );
};
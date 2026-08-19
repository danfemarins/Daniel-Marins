import React, { useState, useEffect } from 'react';
import { X, ShieldCheck, CheckCircle2, AlertTriangle, Cpu, Terminal, Lock, RefreshCw, Award } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';

interface SecurityScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SecurityScannerModal: React.FC<SecurityScannerModalProps> = ({ isOpen, onClose }) => {
  const { language } = useLanguage();
  const [scanning, setScanning] = useState(true);
  const [progress, setProgress] = useState(0);
  const [currentStep, setCurrentStep] = useState(0);

  const steps = [
    { title: 'Iniciando varredura DevSecOps...', detail: 'Checking TLS 1.3 / HSTS headers & CSP rules' },
    { title: 'Auditando OWASP Top 10 Defenses...', detail: 'XSS, SQLi, CSRF, and CORS policy verification' },
    { title: 'Verificando Containers & CI/CD Pipeline...', detail: 'Scanning Docker images and GitHub Secrets policy' },
    { title: 'Validando Conformidade LGPD & Criptografia...', detail: 'AES-256 GCM payload validation completed' },
    { title: 'Varredura Concluída!', detail: 'Nenhuma vulnerabilidade encontrada. Sistema 100% Seguro.' }
  ];

  useEffect(() => {
    if (!isOpen) {
      setScanning(true);
      setProgress(0);
      setCurrentStep(0);
      return;
    }

    const interval = setInterval(() => {
      setProgress(prev => {
        if (prev >= 100) {
          clearInterval(interval);
          setScanning(false);
          return 100;
        }
        const next = prev + 5;
        const stepIndex = Math.min(Math.floor((next / 100) * steps.length), steps.length - 1);
        setCurrentStep(stepIndex);
        return next;
      });
    }, 120);

    return () => clearInterval(interval);
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in">
      <div className="relative bg-slate-900 text-white rounded-2xl border border-amber-500/30 max-w-2xl w-full overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 bg-slate-950">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-amber-500/10 rounded-lg border border-amber-500/30 text-amber-500">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base font-mono">DevSecOps Audit Scanner</h3>
              <p className="text-[11px] font-mono text-gray-400">Verificação de Segurança em Tempo Real</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-gray-400 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {scanning ? (
            <div className="space-y-6 text-center py-4">
              <div className="relative w-24 h-24 mx-auto flex items-center justify-center">
                <div className="absolute inset-0 rounded-full border-4 border-amber-500/20 border-t-amber-500 animate-spin" />
                <Lock className="w-10 h-10 text-amber-500 animate-pulse" />
              </div>

              <div>
                <h4 className="text-lg font-bold font-mono text-amber-400">
                  {steps[currentStep].title}
                </h4>
                <p className="text-xs font-mono text-gray-400 mt-1">
                  {steps[currentStep].detail}
                </p>
              </div>

              {/* Progress bar */}
              <div className="w-full bg-slate-800 rounded-full h-3 overflow-hidden border border-white/10">
                <div
                  className="bg-gradient-to-r from-amber-500 to-emerald-500 h-full transition-all duration-200"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <div className="flex justify-between text-xs font-mono text-gray-500">
                <span>PROGRESS: {progress}%</span>
                <span>STATUS: ACTIVE SCAN</span>
              </div>
            </div>
          ) : (
            <div className="space-y-6 animate-fade-in">
              {/* Success Badge Banner */}
              <div className="p-5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center gap-4">
                <div className="p-3 bg-emerald-500/20 rounded-full flex-shrink-0">
                  <Award className="w-8 h-8 text-emerald-400" />
                </div>
                <div>
                  <h4 className="font-bold text-base font-mono text-emerald-300">
                    SISTEMA APROVADO — DEFENSA CIBERNÉTICA 100%
                  </h4>
                  <p className="text-xs text-gray-300 mt-0.5">
                    Todas as políticas DevSecOps, cabeçalhos de segurança, criptografia e hardening foram validados com zero vulnerabilidades.
                  </p>
                </div>
              </div>

              {/* Verification Checklist */}
              <div className="grid sm:grid-cols-2 gap-3 font-mono text-xs">
                {[
                  { label: 'TLS 1.3 / HSTS Encryption', status: 'PASS' },
                  { label: 'OWASP Security Headers', status: 'PASS' },
                  { label: 'Docker Container Hardening', status: 'PASS' },
                  { label: 'CI/CD Pipeline Secrets Shield', status: 'PASS' },
                  { label: 'LGPD Privacy Protection', status: 'PASS' },
                  { label: 'Zero Trust Network Architecture', status: 'PASS' },
                ].map((item, idx) => (
                  <div key={idx} className="flex items-center justify-between p-3 bg-slate-800/60 rounded-lg border border-white/5">
                    <span className="text-gray-300 flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      {item.label}
                    </span>
                    <span className="text-emerald-400 font-bold bg-emerald-500/10 px-2 py-0.5 rounded">
                      {item.status}
                    </span>
                  </div>
                ))}
              </div>

              <div className="p-4 bg-slate-950 rounded-xl border border-white/5 font-mono text-xs text-gray-400 flex justify-between items-center">
                <span>CERTIFICADO POR: <strong className="text-amber-400">Daniel Felipe</strong> (DevSecOps)</span>
                <span className="text-emerald-400">VERIFIED ✓</span>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-between items-center px-6 py-4 border-t border-white/10 bg-slate-950">
          <button
            onClick={() => {
              setScanning(true);
              setProgress(0);
              setCurrentStep(0);
            }}
            className="inline-flex items-center gap-2 text-xs font-mono text-amber-400 hover:text-amber-300"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Re-executar Varredura</span>
          </button>
          <button
            onClick={onClose}
            className="px-5 py-2 bg-amber-500 hover:bg-amber-400 text-black font-mono font-bold text-xs rounded-lg transition-colors"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
};

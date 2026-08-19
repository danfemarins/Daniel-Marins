import React, { useEffect, useRef } from 'react';
import { X, ShieldCheck, Terminal as TerminalIcon } from 'lucide-react';

interface MatrixRainModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const MatrixRainModal: React.FC<MatrixRainModalProps> = ({ isOpen, onClose }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };

    window.addEventListener('resize', handleResize);

    const chars = '0123456789ABCDEFDEVSECOPSSECDEVDEFENSECYBERLOCKSYS';
    const fontSize = 16;
    const columns = Math.floor(width / fontSize);
    const drops: number[] = Array(columns).fill(1);

    const render = () => {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.05)';
      ctx.fillRect(0, 0, width, height);

      ctx.fillStyle = '#f59e0b';
      ctx.font = `${fontSize}px monospace`;

      for (let i = 0; i < drops.length; i++) {
        const text = chars.charAt(Math.floor(Math.random() * chars.length));
        const x = i * fontSize;
        const y = drops[i] * fontSize;

        // Alternate colors for cyber feel
        if (Math.random() > 0.9) {
          ctx.fillStyle = '#ffffff';
        } else if (Math.random() > 0.8) {
          ctx.fillStyle = '#10b981';
        } else {
          ctx.fillStyle = '#f59e0b';
        }

        ctx.fillText(text, x, y);

        if (y > height && Math.random() > 0.975) {
          drops[i] = 0;
        }

        drops[i]++;
      }

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animationFrameId);
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] bg-black/95 flex flex-col items-center justify-center animate-fade-in">
      <canvas ref={canvasRef} className="absolute inset-0 z-0" />

      {/* Control Banner */}
      <div className="relative z-10 max-w-lg w-full mx-4 p-6 glass rounded-2xl border border-amber-500/30 text-center shadow-2xl backdrop-blur-md">
        <div className="flex items-center justify-between mb-4 pb-3 border-b border-amber-500/20">
          <div className="flex items-center gap-2 text-amber-500 font-mono font-bold text-sm">
            <TerminalIcon className="w-4 h-4 animate-pulse" />
            <span>DEVSECOPS MATRIX MODE</span>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-gray-400 hover:text-amber-400 hover:bg-white/10 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-3 font-mono text-sm text-gray-300">
          <div className="p-3 bg-black/50 rounded-lg border border-amber-500/20 text-left text-xs text-amber-400">
            <p className="text-emerald-400 font-bold mb-1">[✓] CYBER DEFENSE OVERRIDE ACTIVATED</p>
            <p>&gt; Target: Daniel Felipe Portfolio</p>
            <p>&gt; Status: 100% Secure System</p>
            <p>&gt; Security Clearance: Sudo Root Granted</p>
          </div>
          <p className="text-xs text-gray-400">
            Você desbloqueou o modo cibernético secreto! Digite <code className="text-amber-400 font-bold">help</code> ou <code className="text-amber-400 font-bold">scan</code> no terminal do site para mais surpresas.
          </p>
        </div>

        <button
          onClick={onClose}
          className="mt-6 w-full py-2.5 bg-gradient-to-r from-amber-500 to-orange-500 text-black font-mono font-bold rounded-xl hover:from-amber-400 hover:to-orange-400 transition-all shadow-lg shadow-amber-500/20 flex items-center justify-center gap-2"
        >
          <ShieldCheck className="w-4 h-4" />
          <span>Retornar ao Sistema</span>
        </button>
      </div>
    </div>
  );
};

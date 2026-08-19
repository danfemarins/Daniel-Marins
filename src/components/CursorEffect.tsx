import React, { useEffect, useRef, useState } from 'react';

export const CursorEffect: React.FC = () => {
  const cursorDotRef = useRef<HTMLDivElement>(null);
  const cursorRingRef = useRef<HTMLDivElement>(null);
  const [isPointer, setIsPointer] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const pos = useRef({ x: 0, y: 0 });
  const ringPos = useRef({ x: 0, y: 0 });
  const animFrameRef = useRef<number>(0);

  useEffect(() => {
    // Hide default cursor
    document.documentElement.style.cursor = 'none';

    const handleMouseMove = (e: MouseEvent) => {
      pos.current = { x: e.clientX, y: e.clientY };
      setIsVisible(true);

      // Instantly move the dot
      if (cursorDotRef.current) {
        cursorDotRef.current.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;
      }

      // Check if hovering over interactive element
      const target = e.target as HTMLElement;
      const interactive = target.closest('a, button, input, textarea, [role="button"], select, label');
      setIsPointer(!!interactive);
    };

    const handleMouseLeave = () => setIsVisible(false);
    const handleMouseEnter = () => setIsVisible(true);

    // Smooth ring follow via animation frame
    const animateRing = () => {
      ringPos.current.x += (pos.current.x - ringPos.current.x) * 0.12;
      ringPos.current.y += (pos.current.y - ringPos.current.y) * 0.12;

      if (cursorRingRef.current) {
        cursorRingRef.current.style.transform = `translate(${ringPos.current.x}px, ${ringPos.current.y}px)`;
      }

      animFrameRef.current = requestAnimationFrame(animateRing);
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    document.addEventListener('mouseleave', handleMouseLeave);
    document.addEventListener('mouseenter', handleMouseEnter);
    animFrameRef.current = requestAnimationFrame(animateRing);

    return () => {
      document.documentElement.style.cursor = '';
      window.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseleave', handleMouseLeave);
      document.removeEventListener('mouseenter', handleMouseEnter);
      cancelAnimationFrame(animFrameRef.current);
    };
  }, []);

  return (
    <>
      {/* Outer trailing ring */}
      <div
        ref={cursorRingRef}
        className="fixed pointer-events-none z-[9999] -translate-x-1/2 -translate-y-1/2 transition-opacity duration-300"
        style={{
          top: 0,
          left: 0,
          opacity: isVisible ? 1 : 0,
          willChange: 'transform',
        }}
      >
        <div
          className="rounded-full border border-amber-500/60 transition-all duration-200 ease-out"
          style={{
            width: isPointer ? '48px' : '32px',
            height: isPointer ? '48px' : '32px',
            transform: 'translate(-50%, -50%)',
            boxShadow: isPointer
              ? '0 0 16px rgba(245,158,11,0.4), inset 0 0 8px rgba(245,158,11,0.1)'
              : '0 0 8px rgba(245,158,11,0.25)',
            background: isPointer
              ? 'rgba(245,158,11,0.06)'
              : 'transparent',
          }}
        />
      </div>

      {/* Inner dot */}
      <div
        ref={cursorDotRef}
        className="fixed pointer-events-none z-[9999] transition-opacity duration-300"
        style={{
          top: 0,
          left: 0,
          opacity: isVisible ? 1 : 0,
          willChange: 'transform',
        }}
      >
        <div
          className="rounded-full bg-amber-500 transition-all duration-150 ease-out"
          style={{
            width: isPointer ? '6px' : '5px',
            height: isPointer ? '6px' : '5px',
            transform: 'translate(-50%, -50%)',
            boxShadow: '0 0 6px rgba(245,158,11,0.9)',
          }}
        />
      </div>
    </>
  );
};

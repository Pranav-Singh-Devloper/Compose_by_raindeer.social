'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';

interface MotionSafeContextProps {
  reduceMotion: boolean;
  setReduceMotion: (val: boolean) => void;
}

const MotionSafeContext = createContext<MotionSafeContextProps>({
  reduceMotion: false,
  setReduceMotion: () => {},
});

export const useMotionSafe = () => useContext(MotionSafeContext);

export const MotionSafeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [reduceMotion, setReduceMotionState] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('reduce-motion');
      if (stored !== null) return stored === 'true';
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
    return false;
  });

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const listener = (e: MediaQueryListEvent) => {
      setReduceMotionState(e.matches);
    };
    mediaQuery.addEventListener('change', listener);
    return () => mediaQuery.removeEventListener('change', listener);
  }, []);

  const setReduceMotion = (val: boolean) => {
    setReduceMotionState(val);
    localStorage.setItem('reduce-motion', String(val));
  };

  return (
    <MotionSafeContext.Provider value={{ reduceMotion, setReduceMotion }}>
      {children}
    </MotionSafeContext.Provider>
  );
};

export const MotionSafe: React.FC<{
  children: React.ReactNode;
  fallback?: React.ReactNode;
}> = ({ children, fallback }) => {
  const { reduceMotion } = useMotionSafe();
  if (reduceMotion) {
    return <>{fallback !== undefined ? fallback : children}</>;
  }
  return <>{children}</>;
};

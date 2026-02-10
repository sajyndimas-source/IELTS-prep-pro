
import React from 'react';
import { useApp } from '../context/AppContext';

const Snowflakes: React.FC = () => {
  const { effectsEnabled } = useApp();
  
  if (!effectsEnabled) return null;

  const snowflakes = Array.from({ length: 15 });
  return (
    <div className="fixed inset-0 pointer-events-none z-[0]" aria-hidden="true">
      {snowflakes.map((_, i) => (
        <div 
          key={i} 
          className="snowflake" 
          style={{
            left: `${Math.random() * 100}%`,
            animationDelay: `${Math.random() * 5}s`,
            opacity: Math.random() * 0.7 + 0.3,
          }}
        >
          {['❄', '❅', '❆', '•'][Math.floor(Math.random() * 4)]}
        </div>
      ))}
    </div>
  );
};

export default Snowflakes;

import React from 'react';
import { motion } from 'motion/react';

const MultiplayerTransition: React.FC = () => {
  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="fixed inset-0 z-[200] bg-sky-400 flex flex-col items-center justify-end overflow-hidden"
    >
      {/* Blue Sky and Clouds */}
      <div className="absolute inset-0 bg-gradient-to-b from-blue-400 to-blue-200" />
      
      {/* Clouds */}
      {[...Array(6)].map((_, i) => (
        <motion.div
          key={i}
          animate={{ x: [0, 20, 0] }}
          transition={{ duration: 5 + i, repeat: Infinity, ease: "easeInOut" }}
          className="absolute bg-white/60 blur-xl rounded-full"
          style={{
            width: 200 + i * 50,
            height: 100 + i * 20,
            top: `${10 + i * 15}%`,
            left: `${-10 + i * 25}%`
          }}
        />
      ))}

      {/* Earth Surface (Greenery) */}
      <div className="absolute bottom-0 w-full h-40 bg-green-500 rounded-[100%_100%_0_0] scale-x-150 translate-y-20" />

      {/* Two Long Rockets */}
      <div className="relative z-10 flex space-x-32 mb-20">
        <div className="flex flex-col items-center">
          {/* Rocket 1 */}
          <motion.div 
            animate={{ y: [0, -2000] }}
            transition={{ duration: 4, delay: 2, ease: "easeIn" }}
            className="w-12 h-48 bg-slate-200 rounded-t-full border-4 border-slate-300 relative shadow-2xl"
          >
             <div className="absolute top-8 left-1/2 -translate-x-1/2 w-4 h-8 bg-black/20 rounded-full" />
             {/* Fins */}
             <div className="absolute -left-6 bottom-0 w-6 h-12 bg-red-600 rounded-bl-3xl" />
             <div className="absolute -right-6 bottom-0 w-6 h-12 bg-red-600 rounded-br-3xl" />
             
             {/* Thrust */}
             <motion.div 
               animate={{ height: [0, 100, 80], opacity: [0, 1, 0.8] }}
               transition={{ duration: 0.2, delay: 2, repeat: Infinity }}
               className="absolute top-full left-1/2 -translate-x-1/2 w-8 bg-orange-500 rounded-b-full blur-sm"
             />
          </motion.div>
          
          {/* Player 1 (Walking) */}
          <motion.div 
            animate={{ x: [0, 0], y: [0, -40], opacity: [1, 0] }}
            transition={{ duration: 1, delay: 0.5 }}
            className="w-6 h-10 bg-red-500 rounded-full mt-4 flex items-center justify-center font-bold text-[8px] text-white"
          >
            P1
          </motion.div>
        </div>

        <div className="flex flex-col items-center">
          {/* Rocket 2 */}
          <motion.div 
            animate={{ y: [0, -2000] }}
            transition={{ duration: 4, delay: 2.5, ease: "easeIn" }}
            className="w-12 h-48 bg-slate-200 rounded-t-full border-4 border-slate-300 relative shadow-2xl"
          >
             <div className="absolute top-8 left-1/2 -translate-x-1/2 w-4 h-8 bg-black/20 rounded-full" />
             {/* Fins */}
             <div className="absolute -left-6 bottom-0 w-6 h-12 bg-blue-600 rounded-bl-3xl" />
             <div className="absolute -right-6 bottom-0 w-6 h-12 bg-blue-600 rounded-br-3xl" />
             
             {/* Thrust */}
             <motion.div 
               animate={{ height: [0, 100, 80], opacity: [0, 1, 0.8] }}
               transition={{ duration: 0.2, delay: 2.5, repeat: Infinity }}
               className="absolute top-full left-1/2 -translate-x-1/2 w-8 bg-yellow-500 rounded-b-full blur-sm"
             />
          </motion.div>

          {/* Player 2 (Walking) */}
          <motion.div 
            animate={{ x: [0, 0], y: [0, -40], opacity: [1, 0] }}
            transition={{ duration: 1, delay: 1 }}
            className="w-6 h-10 bg-blue-500 rounded-full mt-4 flex items-center justify-center font-bold text-[8px] text-white"
          >
            P2
          </motion.div>
        </div>
      </div>

      {/* Mission Text */}
      <motion.div 
        initial={{ y: 50, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 3 }}
        className="absolute bottom-20 text-center"
      >
        <h2 className="text-4xl font-orbitron font-bold text-slate-900 uppercase tracking-tighter">Ascending to Orbit</h2>
        <p className="text-slate-600 font-bold uppercase tracking-widest text-xs mt-2">Initializing Neural Link...</p>
      </motion.div>
    </motion.div>
  );
};

export default MultiplayerTransition;

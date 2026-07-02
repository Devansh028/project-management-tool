import React from 'react';
import { motion } from 'framer-motion';
import { FolderKanban, Users, BarChart3 } from 'lucide-react';

export const AuthIllustration = () => {
  return (
    <div className="w-full h-full min-h-[300px] lg:min-h-full flex items-center justify-center p-8 lg:p-12 relative overflow-hidden bg-gradient-to-br from-[#FDFBD4] to-[#FFFFE3] dark:from-[#111111] dark:to-[#1A1A1A]">
      <div className="absolute top-1/4 left-1/4 w-[400px] h-[400px] bg-[#C05800]/20 rounded-full blur-[100px] animate-pulse pointer-events-none mix-blend-screen dark:mix-blend-lighten" />
      <div className="absolute bottom-1/4 right-1/4 w-[300px] h-[300px] bg-[#713600]/20 rounded-full blur-[80px] animate-pulse delay-1000 pointer-events-none mix-blend-screen dark:mix-blend-lighten" />

      <motion.div
        initial={{ y: 0 }}
        animate={{ y: [-10, 10, -10] }}
        transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
        className="relative z-10 w-full max-w-lg lg:max-w-xl rounded-[24px] shadow-2xl shadow-[#C05800]/10 dark:shadow-[#713600]/20 bg-white/10 backdrop-blur-sm p-8 border border-white/20 dark:border-white/5"
      >
        <div className="grid grid-cols-3 gap-4 mb-6">
          {[
            { icon: FolderKanban, label: 'Projects' },
            { icon: Users, label: 'Teams' },
            { icon: BarChart3, label: 'Analytics' },
          ].map(({ icon: Icon, label }) => (
            <div key={label} className="flex flex-col items-center gap-2 p-4 rounded-xl bg-white/40 dark:bg-white/5">
              <Icon className="h-8 w-8 text-[#C05800] dark:text-[#FDFBD4]" />
              <span className="text-xs font-medium text-[#38240D] dark:text-[#FDFBD4]">{label}</span>
            </div>
          ))}
        </div>
        <div className="space-y-3">
          <div className="h-3 w-3/4 rounded-full bg-[#C05800]/30" />
          <div className="h-3 w-full rounded-full bg-[#713600]/20" />
          <div className="h-3 w-5/6 rounded-full bg-[#C05800]/20" />
        </div>
      </motion.div>

      <div className="absolute bottom-8 left-8 lg:bottom-12 lg:left-12 z-20">
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.5, duration: 0.8 }}
          className="bg-white/30 dark:bg-black/30 backdrop-blur-md border border-white/20 dark:border-white/10 p-6 rounded-2xl max-w-sm hidden lg:block"
        >
          <h2 className="text-2xl font-bold text-[#38240D] dark:text-[#FDFBD4] mb-2">ProjectFlow</h2>
          <p className="text-sm text-[#4A4A4A] dark:text-[#CBCBCB]">
            Streamline your workflow with enterprise-grade tools designed for modern teams.
          </p>
        </motion.div>
      </div>
    </div>
  );
};

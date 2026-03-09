'use client';

import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { SuitSpade, SuitHeart, SuitDiamond, SuitClub } from '@/lib/icons';
import GoldButton from '@/components/ui/GoldButton';
import OutlineButton from '@/components/ui/OutlineButton';
import PageShell from '@/components/layout/PageShell';

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.12, delayChildren: 0.1 },
  },
};

const item = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: 'easeOut' as const } },
};

const steps = [
  { Icon: SuitSpade, text: 'Create a table & add your crew' },
  { Icon: SuitHeart, text: 'Friends join from their phones' },
  { Icon: SuitDiamond, text: 'Pick a scenario & pair people up' },
  { Icon: SuitClub, text: 'Reveal the pairings & react' },
];

export default function LandingPage() {
  const router = useRouter();
  const [showJoinInput, setShowJoinInput] = useState(false);
  const [joinCode, setJoinCode] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  function handleJoinClick() {
    setShowJoinInput(true);
    setTimeout(() => inputRef.current?.focus(), 100);
  }

  function handleJoinSubmit() {
    const code = joinCode.trim().toUpperCase();
    if (code.length > 0) {
      router.push(`/join/${code}`);
    }
  }

  return (
    <PageShell felt>
      <motion.div
        variants={container}
        initial="hidden"
        animate="show"
        className="flex flex-col items-center justify-center min-h-[85vh] text-center"
      >
        {/* Title */}
        <motion.h1
          variants={item}
          className="font-display text-5xl sm:text-7xl font-bold text-gold tracking-tight"
        >
          TWO PAIR
        </motion.h1>

        {/* Suit icons row */}
        <motion.div variants={item} className="flex items-center gap-3 mt-4">
          <SuitSpade className="w-5 h-5 text-gold" />
          <SuitHeart className="w-5 h-5 text-gold" />
          <SuitDiamond className="w-5 h-5 text-gold" />
          <SuitClub className="w-5 h-5 text-gold" />
        </motion.div>

        {/* Tagline */}
        <motion.p
          variants={item}
          className="mt-5 font-body text-xs sm:text-sm uppercase tracking-widest text-gold/60"
        >
          Deal your friends into duos
        </motion.p>

        {/* Buttons */}
        <motion.div
          variants={item}
          className="mt-10 flex flex-col items-center gap-3 w-full max-w-xs"
        >
          <GoldButton
            onClick={() => router.push('/create')}
            className="w-full"
          >
            Create a Table
          </GoldButton>

          <AnimatePresence mode="wait">
            {!showJoinInput ? (
              <motion.div
                key="join-btn"
                initial={{ opacity: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.2 }}
                className="w-full"
              >
                <OutlineButton onClick={handleJoinClick} className="w-full">
                  Join a Table
                </OutlineButton>
              </motion.div>
            ) : (
              <motion.div
                key="join-input"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.25, ease: 'easeOut' }}
                className="w-full flex gap-2"
              >
                <input
                  ref={inputRef}
                  type="text"
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  onKeyDown={(e) => e.key === 'Enter' && handleJoinSubmit()}
                  placeholder="Enter join code"
                  maxLength={8}
                  className="
                    flex-1 px-4 py-3 rounded-lg
                    bg-night-light border border-gold/30
                    text-white font-body text-sm tracking-wider
                    placeholder:text-white/30
                    focus:outline-none focus:ring-2 focus:ring-gold/50 focus:border-gold/60
                    transition-all duration-200
                    uppercase
                  "
                />
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={handleJoinSubmit}
                  disabled={joinCode.trim().length === 0}
                  className="
                    px-4 py-3 rounded-lg
                    bg-gradient-to-b from-gold to-gold-dark
                    text-night font-body font-semibold text-sm
                    disabled:opacity-40 disabled:cursor-not-allowed
                    cursor-pointer
                    transition-opacity duration-200
                  "
                >
                  <ArrowRight className="w-5 h-5" />
                </motion.button>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        {/* Divider */}
        <motion.div
          variants={item}
          className="mt-16 mb-8 w-16 h-px bg-gold/20"
        />

        {/* How it works */}
        <motion.div variants={item} className="w-full max-w-sm">
          <h2 className="font-body text-xs uppercase tracking-widest text-white/40 mb-6">
            How it works
          </h2>

          <div className="grid gap-4 text-left">
            {steps.map(({ Icon, text }, i) => (
              <motion.div
                key={i}
                variants={item}
                className="flex items-start gap-3"
              >
                <div className="mt-0.5 shrink-0">
                  <Icon className="w-4 h-4 text-gold/70" />
                </div>
                <p className="font-body text-sm text-white/60 leading-relaxed">
                  {text}
                </p>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </motion.div>
    </PageShell>
  );
}

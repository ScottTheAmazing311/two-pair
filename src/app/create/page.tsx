'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Spade, ArrowLeft } from 'lucide-react';
import { SuitSpade, SuitHeart } from '@/lib/icons';
import GoldButton from '@/components/ui/GoldButton';
import OutlineButton from '@/components/ui/OutlineButton';
import Avatar from '@/components/ui/Avatar';
import PageShell from '@/components/layout/PageShell';
import { cn, getAvatarColor } from '@/lib/utils';
import { setGroupSession } from '@/lib/session';

const slideVariants = {
  enter: (direction: number) => ({
    x: direction > 0 ? 80 : -80,
    opacity: 0,
  }),
  center: {
    x: 0,
    opacity: 1,
  },
  exit: (direction: number) => ({
    x: direction > 0 ? -80 : 80,
    opacity: 0,
  }),
};

const STEPS = ['Name Your Table', 'Add Your Crew'];

export default function CreatePage() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState(1);
  const [tableName, setTableName] = useState('');
  const [friendName, setFriendName] = useState('');
  const [friends, setFriends] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  function goNext() {
    if (step === 0 && tableName.trim().length === 0) return;
    setDirection(1);
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
  }

  function goBack() {
    setDirection(-1);
    setStep((s) => Math.max(s - 1, 0));
  }

  function addFriend() {
    const name = friendName.trim();
    if (name.length === 0) return;
    setFriends((prev) => [...prev, name]);
    setFriendName('');
  }

  function removeFriend(index: number) {
    setFriends((prev) => prev.filter((_, i) => i !== index));
  }

  async function handleSubmit() {
    if (friends.length < 3) return;
    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/groups', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: tableName.trim(),
          friends: friends.map((name) => ({ name })),
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Failed to create table');
      }

      const data = await res.json();
      setGroupSession({
        playerId: data.playerId,
        playerToken: data.playerToken,
        groupId: data.groupId,
        displayName: 'Host',
        isHost: true,
      });
      router.push(`/table/${data.groupId}`);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Something went wrong';
      setError(message);
      setLoading(false);
    }
  }

  return (
    <PageShell felt>
      <div className="flex flex-col items-center min-h-[85vh]">
        {/* Back button */}
        <div className="w-full flex items-center mb-6">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={step === 0 ? () => router.push('/') : goBack}
            className="flex items-center gap-1.5 text-white/40 hover:text-gold/80 transition-colors font-body text-sm cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            {step === 0 ? 'Back' : 'Previous'}
          </motion.button>
        </div>

        {/* Step indicator */}
        <div className="flex items-center gap-2 mb-8">
          {STEPS.map((label, i) => (
            <div key={label} className="flex items-center gap-2">
              <div
                className={cn(
                  'w-8 h-8 rounded-full flex items-center justify-center text-xs font-body font-semibold transition-all duration-300',
                  i <= step
                    ? 'bg-gold text-night'
                    : 'bg-night-light border border-white/10 text-white/30'
                )}
              >
                {i + 1}
              </div>
              {i < STEPS.length - 1 && (
                <div
                  className={cn(
                    'w-8 h-px transition-colors duration-300',
                    i < step ? 'bg-gold/60' : 'bg-white/10'
                  )}
                />
              )}
            </div>
          ))}
        </div>

        {/* Step content */}
        <div className="w-full max-w-sm relative overflow-hidden">
          <AnimatePresence mode="wait" custom={direction}>
            {step === 0 && (
              <motion.div
                key="step-0"
                custom={direction}
                variants={slideVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.3, ease: 'easeInOut' }}
                className="flex flex-col items-center"
              >
                <SuitSpade className="w-8 h-8 text-gold/50 mb-4" />
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-gold mb-2">
                  Name Your Table
                </h1>
                <p className="font-body text-sm text-white/40 mb-8">
                  Give your game a name your crew will recognize
                </p>

                <input
                  type="text"
                  value={tableName}
                  onChange={(e) => setTableName(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && goNext()}
                  placeholder="Friday Night Crew"
                  maxLength={40}
                  autoFocus
                  className="
                    w-full px-4 py-3 rounded-lg
                    bg-night-light border border-gold/20
                    text-white font-body text-sm
                    placeholder:text-white/20
                    focus:outline-none focus:ring-2 focus:ring-gold/40 focus:border-gold/50
                    transition-all duration-200
                  "
                />

                <div className="mt-6 w-full">
                  <GoldButton
                    onClick={goNext}
                    disabled={tableName.trim().length === 0}
                    className="w-full"
                  >
                    Next
                  </GoldButton>
                </div>
              </motion.div>
            )}

            {step === 1 && (
              <motion.div
                key="step-1"
                custom={direction}
                variants={slideVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.3, ease: 'easeInOut' }}
                className="flex flex-col items-center"
              >
                <SuitHeart className="w-8 h-8 text-gold/50 mb-4" />
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-gold mb-2">
                  Add Your Crew
                </h1>
                <p className="font-body text-sm text-white/40 mb-6">
                  At least 3 friends to get the game going
                </p>

                {/* Add friend input */}
                <div className="w-full flex gap-2 mb-4">
                  <input
                    type="text"
                    value={friendName}
                    onChange={(e) => setFriendName(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && addFriend()}
                    placeholder="Friend's name"
                    maxLength={30}
                    className="
                      flex-1 px-4 py-3 rounded-lg
                      bg-night-light border border-gold/20
                      text-white font-body text-sm
                      placeholder:text-white/20
                      focus:outline-none focus:ring-2 focus:ring-gold/40 focus:border-gold/50
                      transition-all duration-200
                    "
                  />
                  <OutlineButton
                    onClick={addFriend}
                    disabled={friendName.trim().length === 0}
                  >
                    Add
                  </OutlineButton>
                </div>

                {/* Friend count */}
                <div className="w-full flex justify-between items-center mb-3">
                  <span className="font-body text-xs text-white/30 uppercase tracking-wider">
                    Your crew
                  </span>
                  <span
                    className={cn(
                      'font-body text-xs uppercase tracking-wider transition-colors',
                      friends.length >= 3 ? 'text-gold/70' : 'text-white/30'
                    )}
                  >
                    {friends.length} added{friends.length < 3 ? ` (need ${3 - friends.length} more)` : ''}
                  </span>
                </div>

                {/* Friends list */}
                <div className="w-full space-y-2 mb-6 max-h-60 overflow-y-auto">
                  <AnimatePresence>
                    {friends.map((name, i) => (
                      <motion.div
                        key={`${name}-${i}`}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 20, height: 0 }}
                        transition={{ duration: 0.2 }}
                        className="flex items-center gap-3 px-3 py-2 rounded-lg bg-night-light/60 border border-white/5"
                      >
                        <Avatar
                          name={name}
                          color={getAvatarColor(i)}
                          size="sm"
                        />
                        <span className="flex-1 font-body text-sm text-white/80">
                          {name}
                        </span>
                        <motion.button
                          whileHover={{ scale: 1.15 }}
                          whileTap={{ scale: 0.9 }}
                          onClick={() => removeFriend(i)}
                          className="text-white/20 hover:text-red-400 transition-colors cursor-pointer p-1"
                        >
                          <X className="w-4 h-4" />
                        </motion.button>
                      </motion.div>
                    ))}
                  </AnimatePresence>

                  {friends.length === 0 && (
                    <div className="py-8 text-center">
                      <p className="font-body text-sm text-white/20">
                        No friends added yet
                      </p>
                    </div>
                  )}
                </div>

                {/* Error */}
                {error && (
                  <motion.p
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="w-full text-center font-body text-sm text-red-400 mb-4"
                  >
                    {error}
                  </motion.p>
                )}

                {/* Submit */}
                <GoldButton
                  onClick={handleSubmit}
                  disabled={friends.length < 3}
                  loading={loading}
                  className="w-full"
                >
                  <Spade className="w-4 h-4" />
                  Deal the Cards
                </GoldButton>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </PageShell>
  );
}

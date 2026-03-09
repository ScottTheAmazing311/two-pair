'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { User, Type, AlertCircle } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { setGroupSession } from '@/lib/session';
import { getAvatarColor } from '@/lib/utils';
import GoldButton from '@/components/ui/GoldButton';
import Avatar from '@/components/ui/Avatar';
import PageShell from '@/components/layout/PageShell';

type Friend = {
  id: string;
  name: string;
  photo_url?: string;
  sort_order: number;
};

type Group = {
  id: string;
  name: string;
  join_code: string;
};

type TabMode = 'pick' | 'type';

export default function JoinPage({ params }: { params: { code: string } }) {
  const router = useRouter();
  const { code } = params;

  const [group, setGroup] = useState<Group | null>(null);
  const [friends, setFriends] = useState<Friend[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [tabMode, setTabMode] = useState<TabMode>('pick');
  const [selectedFriendId, setSelectedFriendId] = useState<string | null>(null);
  const [customName, setCustomName] = useState('');

  // Fetch group and friends on mount
  useEffect(() => {
    async function fetchData() {
      setLoading(true);
      setError(null);

      const { data: groupData, error: groupError } = await supabase
        .from('tp_groups')
        .select('*')
        .eq('join_code', code.toUpperCase())
        .single();

      if (groupError || !groupData) {
        setError('Table not found. Check your invite link and try again.');
        setLoading(false);
        return;
      }

      setGroup(groupData);

      const { data: friendsData, error: friendsError } = await supabase
        .from('tp_friends')
        .select('*')
        .eq('group_id', groupData.id)
        .order('sort_order');

      if (!friendsError && friendsData) {
        setFriends(friendsData);
      }

      setLoading(false);
    }

    fetchData();
  }, [code]);

  const selectedFriend = friends.find((f) => f.id === selectedFriendId);

  const displayName =
    tabMode === 'pick'
      ? selectedFriend?.name ?? ''
      : customName.trim();

  const canSubmit = displayName.length > 0 && !submitting;

  async function handleJoin() {
    if (!canSubmit || !group) return;

    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch('/api/join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          joinCode: code.toUpperCase(),
          friendId: tabMode === 'pick' ? selectedFriendId : undefined,
          displayName,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Failed to join. Please try again.');
        setSubmitting(false);
        return;
      }

      setGroupSession({
        playerId: data.playerId,
        playerToken: data.playerToken,
        groupId: data.groupId,
        displayName: data.displayName,
        isHost: false,
      });

      router.push(`/table/${data.groupId}`);
    } catch {
      setError('Something went wrong. Please try again.');
      setSubmitting(false);
    }
  }

  // Loading skeleton
  if (loading) {
    return (
      <PageShell felt>
        <div className="flex flex-col items-center gap-6 pt-12">
          <div className="w-48 h-8 rounded bg-night-lighter animate-pulse" />
          <div className="w-32 h-5 rounded bg-night-lighter animate-pulse" />
          <div className="w-full max-w-sm space-y-3 mt-8">
            {[...Array(4)].map((_, i) => (
              <div
                key={i}
                className="h-16 rounded-lg bg-night-lighter animate-pulse"
                style={{ animationDelay: `${i * 150}ms` }}
              />
            ))}
          </div>
        </div>
      </PageShell>
    );
  }

  // Error: group not found
  if (!group) {
    return (
      <PageShell felt>
        <div className="flex flex-col items-center gap-4 pt-20 text-center">
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 200 }}
          >
            <AlertCircle className="w-12 h-12 text-red-400" />
          </motion.div>
          <h1 className="font-display text-2xl text-white">
            Table Not Found
          </h1>
          <p className="text-white/50 text-sm max-w-xs">
            {error || 'This invite link is invalid or has expired.'}
          </p>
          <GoldButton onClick={() => router.push('/')} className="mt-4">
            Back to Home
          </GoldButton>
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell felt>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="flex flex-col items-center gap-1 pt-6 pb-4"
      >
        <h1 className="font-display text-3xl sm:text-4xl text-gold text-center">
          {group.name}
        </h1>
        <p className="text-white/40 text-sm tracking-wide uppercase font-body">
          Take a Seat
        </p>
      </motion.div>

      {/* Tab switcher */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15, duration: 0.4 }}
        className="flex justify-center mb-6"
      >
        <div className="inline-flex rounded-lg bg-night-lighter p-1 gap-1">
          <button
            onClick={() => {
              setTabMode('pick');
              setCustomName('');
            }}
            className={`
              flex items-center gap-2 px-4 py-2 rounded-md text-sm font-body
              transition-all duration-200
              ${tabMode === 'pick'
                ? 'bg-felt text-gold shadow-sm'
                : 'text-white/40 hover:text-white/60'
              }
            `}
          >
            <User className="w-4 h-4" />
            Pick your name
          </button>
          <button
            onClick={() => {
              setTabMode('type');
              setSelectedFriendId(null);
            }}
            className={`
              flex items-center gap-2 px-4 py-2 rounded-md text-sm font-body
              transition-all duration-200
              ${tabMode === 'type'
                ? 'bg-felt text-gold shadow-sm'
                : 'text-white/40 hover:text-white/60'
              }
            `}
          >
            <Type className="w-4 h-4" />
            Type a name
          </button>
        </div>
      </motion.div>

      {/* Pick mode: friend cards */}
      <AnimatePresence mode="wait">
        {tabMode === 'pick' && (
          <motion.div
            key="pick"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            transition={{ duration: 0.25 }}
            className="space-y-2 mb-8"
          >
            {friends.length === 0 ? (
              <p className="text-white/30 text-center text-sm py-8">
                No names available. Switch to &quot;Type a name&quot; instead.
              </p>
            ) : (
              friends.map((friend, index) => {
                const isSelected = selectedFriendId === friend.id;
                return (
                  <motion.button
                    key={friend.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05, duration: 0.3 }}
                    onClick={() =>
                      setSelectedFriendId(isSelected ? null : friend.id)
                    }
                    className={`
                      w-full flex items-center gap-3 px-4 py-3 rounded-lg
                      transition-all duration-200 text-left
                      ${isSelected
                        ? 'bg-gold/10 border-2 border-gold shadow-md shadow-gold/10'
                        : 'bg-night-lighter border-2 border-transparent hover:border-white/10 hover:bg-night-light'
                      }
                    `}
                  >
                    <Avatar
                      name={friend.name}
                      photoUrl={friend.photo_url}
                      color={getAvatarColor(index)}
                      size="sm"
                    />
                    <span
                      className={`
                        font-body text-sm
                        ${isSelected ? 'text-gold font-semibold' : 'text-white/80'}
                      `}
                    >
                      {friend.name}
                    </span>
                    {isSelected && (
                      <motion.div
                        layoutId="check"
                        className="ml-auto w-5 h-5 rounded-full bg-gold flex items-center justify-center"
                      >
                        <svg
                          viewBox="0 0 16 16"
                          fill="none"
                          className="w-3 h-3"
                        >
                          <path
                            d="M3 8.5L6.5 12L13 4"
                            stroke="#0d1117"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </motion.div>
                    )}
                  </motion.button>
                );
              })
            )}
          </motion.div>
        )}

        {/* Type mode: custom name input */}
        {tabMode === 'type' && (
          <motion.div
            key="type"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.25 }}
            className="mb-8"
          >
            <label className="block text-white/40 text-xs uppercase tracking-wider mb-2 font-body">
              Your display name
            </label>
            <input
              type="text"
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
              placeholder="Enter your name..."
              maxLength={24}
              autoFocus
              className="
                w-full px-4 py-3 rounded-lg
                bg-night-lighter border-2 border-white/10
                text-white font-body text-sm
                placeholder:text-white/20
                focus:outline-none focus:border-gold focus:bg-night-light
                transition-all duration-200
              "
              onKeyDown={(e) => {
                if (e.key === 'Enter' && canSubmit) handleJoin();
              }}
            />
            <p className="text-white/20 text-xs mt-2 text-right font-body">
              {customName.length}/24
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Error message */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="mb-4 px-4 py-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm font-body text-center"
          >
            {error}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Join button */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3, duration: 0.4 }}
      >
        <GoldButton
          onClick={handleJoin}
          disabled={!canSubmit}
          loading={submitting}
          className="w-full text-base py-4"
        >
          Take a Seat
        </GoldButton>
      </motion.div>
    </PageShell>
  );
}

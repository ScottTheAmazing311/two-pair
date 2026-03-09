'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, X, Check, Clock } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { SuitSpade, SuitHeart, SuitDiamond, SuitClub, ScenarioIcon } from '@/lib/icons';
import { getScenario } from '@/lib/scenarios';
import GoldButton from '@/components/ui/GoldButton';
import OutlineButton from '@/components/ui/OutlineButton';
import Avatar from '@/components/ui/Avatar';
import PageShell from '@/components/layout/PageShell';
import { getGroupSession, type PlayerSession } from '@/lib/session';
import { cn, getAvatarColor } from '@/lib/utils';

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

interface Friend {
  id: string;
  name: string;
  photo_url?: string;
  sort_order: number;
}

interface Round {
  id: string;
  group_id: string;
  scenario_key: string;
  status: string;
  created_at: string;
}

interface Player {
  id: string;
  display_name: string;
  is_host: boolean;
  sort_order: number;
}

interface Pairing {
  friend1: Friend | null;
  friend2: Friend | null;
  reasons: [string, string, string];
}

/* ------------------------------------------------------------------ */
/*  Suit icon bullets                                                  */
/* ------------------------------------------------------------------ */

const REASON_SUITS = [
  { Icon: SuitSpade, placeholder: 'Because they would...' },
  { Icon: SuitHeart, placeholder: 'The secret weapon is...' },
  { Icon: SuitDiamond, placeholder: 'Nobody knows this but...' },
];

/* ------------------------------------------------------------------ */
/*  Component                                                          */
/* ------------------------------------------------------------------ */

export default function RoundPage() {
  const params = useParams();
  const router = useRouter();
  const groupId = params.groupId as string;

  const [session, setSession] = useState<PlayerSession | null>(null);
  const [round, setRound] = useState<Round | null>(null);
  const [friends, setFriends] = useState<Friend[]>([]);
  const [players, setPlayers] = useState<Player[]>([]);
  const [pairings, setPairings] = useState<Pairing[]>([
    { friend1: null, friend2: null, reasons: ['', '', ''] },
  ]);
  const [activePicker, setActivePicker] = useState<{
    pairingIdx: number;
    slot: 'friend1' | 'friend2';
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submittedPlayerIds, setSubmittedPlayerIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);

  /* ---------------------------------------------------------------- */
  /*  Bootstrap: session, round, friends, players                      */
  /* ---------------------------------------------------------------- */

  useEffect(() => {
    const sess = getGroupSession(groupId);
    if (!sess) {
      router.replace(`/join?group=${groupId}`);
      return;
    }
    setSession(sess);

    async function init() {
      // Fetch current open round
      const { data: roundData } = await supabase
        .from('tp_rounds')
        .select('*')
        .eq('group_id', groupId)
        .eq('status', 'open')
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      if (!roundData) {
        router.replace(`/table/${groupId}`);
        return;
      }
      setRound(roundData);

      // Fetch friends
      const { data: friendData } = await supabase
        .from('tp_friends')
        .select('*')
        .eq('group_id', groupId)
        .order('sort_order');

      if (friendData) setFriends(friendData);

      // Fetch players
      const { data: playerData } = await supabase
        .from('tp_players')
        .select('id, display_name, is_host, sort_order')
        .eq('group_id', groupId)
        .order('sort_order');

      if (playerData) setPlayers(playerData);

      // Check if already submitted
      if (sess) {
        const { data: existingSub } = await supabase
          .from('tp_submissions')
          .select('id')
          .eq('round_id', roundData.id)
          .eq('player_id', sess.playerId)
          .maybeSingle();

        if (existingSub) setSubmitted(true);
      }

      // Fetch existing submissions
      const { data: subs } = await supabase
        .from('tp_submissions')
        .select('player_id')
        .eq('round_id', roundData.id);

      if (subs) {
        setSubmittedPlayerIds(new Set(subs.map((s) => s.player_id)));
      }

      setLoading(false);
    }

    init();
  }, [groupId, router]);

  /* ---------------------------------------------------------------- */
  /*  Real-time: round status changes                                  */
  /* ---------------------------------------------------------------- */

  useEffect(() => {
    if (!round) return;

    const channel = supabase
      .channel(`round-status-${round.id}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'tp_rounds',
          filter: `id=eq.${round.id}`,
        },
        (payload) => {
          if (payload.new.status === 'revealed') {
            router.push(`/table/${groupId}/reveal`);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [round, groupId, router]);

  /* ---------------------------------------------------------------- */
  /*  Real-time: submissions tracker                                   */
  /* ---------------------------------------------------------------- */

  useEffect(() => {
    if (!round) return;

    const channel = supabase
      .channel(`submissions-${round.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'tp_submissions',
          filter: `round_id=eq.${round.id}`,
        },
        (payload) => {
          setSubmittedPlayerIds((prev) => {
            const next = new Set(Array.from(prev));
            next.add(payload.new.player_id);
            return next;
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [round]);

  /* ---------------------------------------------------------------- */
  /*  Helpers                                                          */
  /* ---------------------------------------------------------------- */

  const selectedFriendIds = pairings.flatMap((p) =>
    [p.friend1?.id, p.friend2?.id].filter(Boolean)
  ) as string[];

  const canSubmit =
    pairings.every(
      (p) =>
        p.friend1 &&
        p.friend2 &&
        p.reasons.some((r) => r.trim().length > 0)
    ) && !submitting;

  const selectFriend = useCallback(
    (friend: Friend) => {
      if (!activePicker) return;
      const { pairingIdx, slot } = activePicker;

      setPairings((prev) => {
        const next = [...prev];
        next[pairingIdx] = { ...next[pairingIdx], [slot]: friend };
        return next;
      });
      setActivePicker(null);
    },
    [activePicker]
  );

  const clearSlot = useCallback((pairingIdx: number, slot: 'friend1' | 'friend2') => {
    setPairings((prev) => {
      const next = [...prev];
      next[pairingIdx] = { ...next[pairingIdx], [slot]: null };
      return next;
    });
  }, []);

  const updateReason = useCallback(
    (pairingIdx: number, reasonIdx: number, value: string) => {
      setPairings((prev) => {
        const next = [...prev];
        const reasons = [...next[pairingIdx].reasons] as [string, string, string];
        reasons[reasonIdx] = value;
        next[pairingIdx] = { ...next[pairingIdx], reasons };
        return next;
      });
    },
    []
  );

  const addPairing = useCallback(() => {
    setPairings((prev) => [
      ...prev,
      { friend1: null, friend2: null, reasons: ['', '', ''] },
    ]);
  }, []);

  const removePairing = useCallback((idx: number) => {
    setPairings((prev) => prev.filter((_, i) => i !== idx));
  }, []);

  /* ---------------------------------------------------------------- */
  /*  Submit                                                           */
  /* ---------------------------------------------------------------- */

  const handleSubmit = useCallback(async () => {
    if (!session || !round || !canSubmit) return;
    setSubmitting(true);

    try {
      const res = await fetch('/api/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          roundId: round.id,
          playerToken: session.playerToken,
          pairings: pairings.map((p) => ({
            friend1Id: p.friend1!.id,
            friend2Id: p.friend2!.id,
            reasons: p.reasons.filter((r) => r.trim()),
          })),
        }),
      });

      if (res.ok) {
        setSubmitted(true);
      } else {
        const data = await res.json();
        if (res.status === 409) {
          setSubmitted(true);
        } else {
          console.error('Submit failed:', data.error);
        }
      }
    } catch (err) {
      console.error('Submit error:', err);
    } finally {
      setSubmitting(false);
    }
  }, [session, round, canSubmit, pairings]);

  /* ---------------------------------------------------------------- */
  /*  Reveal (host only)                                               */
  /* ---------------------------------------------------------------- */

  const handleReveal = useCallback(async () => {
    if (!session || !round) return;

    try {
      await fetch('/api/rounds', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          roundId: round.id,
          playerToken: session.playerToken,
        }),
      });
    } catch (err) {
      console.error('Reveal error:', err);
    }
  }, [session, round]);

  /* ---------------------------------------------------------------- */
  /*  Render: loading                                                  */
  /* ---------------------------------------------------------------- */

  if (loading) {
    return (
      <PageShell felt>
        <div className="flex items-center justify-center min-h-[60vh]">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
          >
            <SuitClub className="w-10 h-10 text-gold/40" />
          </motion.div>
        </div>
      </PageShell>
    );
  }

  if (!round) return null;

  const scenario = getScenario(round.scenario_key);

  /* ---------------------------------------------------------------- */
  /*  Render: waiting state                                            */
  /* ---------------------------------------------------------------- */

  if (submitted) {
    return (
      <PageShell felt>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col items-center gap-8 pt-12"
        >
          {/* Pulsing suit icons */}
          <div className="flex items-center gap-4">
            {[SuitSpade, SuitHeart, SuitDiamond, SuitClub].map((Suit, i) => (
              <motion.div
                key={i}
                animate={{
                  opacity: [0.3, 0.7, 0.3],
                  scale: [1, 1.15, 1],
                }}
                transition={{
                  duration: 2,
                  repeat: Infinity,
                  delay: i * 0.3,
                  ease: 'easeInOut',
                }}
              >
                <Suit className="w-8 h-8 text-gold" />
              </motion.div>
            ))}
          </div>

          <h2 className="font-display text-2xl text-gold text-center">
            Waiting for others...
          </h2>

          {/* Player status list */}
          <div className="w-full max-w-sm space-y-3">
            {players.map((player, i) => {
              const hasSubmitted = submittedPlayerIds.has(player.id);
              return (
                <motion.div
                  key={player.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.1 }}
                  className={cn(
                    'flex items-center gap-3 px-4 py-3 rounded-lg',
                    'bg-night-light/50 border border-white/5'
                  )}
                >
                  <Avatar
                    name={player.display_name}
                    color={getAvatarColor(player.sort_order)}
                    size="sm"
                  />
                  <span className="flex-1 font-body text-sm text-white/80">
                    {player.display_name}
                  </span>
                  {hasSubmitted ? (
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ type: 'spring', stiffness: 400, damping: 15 }}
                    >
                      <Check className="w-5 h-5 text-green-400" />
                    </motion.div>
                  ) : (
                    <Clock className="w-5 h-5 text-white/20 animate-pulse-suit" />
                  )}
                </motion.div>
              );
            })}
          </div>

          {/* Host reveal button */}
          {session?.isHost && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
              className="pt-4"
            >
              <GoldButton onClick={handleReveal}>
                <SuitSpade className="w-4 h-4" />
                Reveal All
              </GoldButton>
            </motion.div>
          )}
        </motion.div>
      </PageShell>
    );
  }

  /* ---------------------------------------------------------------- */
  /*  Render: active round                                             */
  /* ---------------------------------------------------------------- */

  return (
    <PageShell felt>
      {/* Scenario header */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center mb-8"
      >
        {scenario && (
          <>
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-gold/10 border border-gold/20 mb-4">
              <ScenarioIcon icon={scenario.icon} className="w-7 h-7 text-gold" />
            </div>
            <h1 className="font-display text-2xl sm:text-3xl text-gold mb-2">
              {scenario.title}
            </h1>
            <p className="font-body text-sm text-white/50 max-w-xs mx-auto">
              {scenario.desc}
            </p>
          </>
        )}
      </motion.div>

      {/* Pairing cards */}
      <div className="space-y-6">
        <AnimatePresence mode="popLayout">
          {pairings.map((pairing, pairingIdx) => (
            <motion.div
              key={pairingIdx}
              layout
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9, y: -20 }}
              transition={{ type: 'spring', stiffness: 300, damping: 25 }}
            >
              {/* Pairing number badge (only when multiple) */}
              {pairings.length > 1 && (
                <div className="flex items-center justify-between mb-2 px-1">
                  <span className="font-display text-xs text-gold/60 tracking-wider uppercase">
                    Pair {pairingIdx + 1}
                  </span>
                  <button
                    onClick={() => removePairing(pairingIdx)}
                    className="text-white/30 hover:text-red-400 transition-colors p-1 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              {/* Card table (green felt) */}
              <div
                className="rounded-xl p-6 border border-gold/10"
                style={{
                  background:
                    'radial-gradient(ellipse at 50% 50%, #1a3a2a 0%, #0f2218 100%)',
                }}
              >
                {/* Pairing slots */}
                <div className="flex items-center justify-center gap-4 mb-6">
                  {/* Slot 1 */}
                  <PairingSlot
                    friend={pairing.friend1}
                    onTap={() =>
                      setActivePicker(
                        activePicker?.pairingIdx === pairingIdx &&
                          activePicker?.slot === 'friend1'
                          ? null
                          : { pairingIdx, slot: 'friend1' }
                      )
                    }
                    onClear={() => clearSlot(pairingIdx, 'friend1')}
                    isActive={
                      activePicker?.pairingIdx === pairingIdx &&
                      activePicker?.slot === 'friend1'
                    }
                  />

                  {/* Ampersand */}
                  <span className="font-display text-2xl text-gold select-none">
                    &amp;
                  </span>

                  {/* Slot 2 */}
                  <PairingSlot
                    friend={pairing.friend2}
                    onTap={() =>
                      setActivePicker(
                        activePicker?.pairingIdx === pairingIdx &&
                          activePicker?.slot === 'friend2'
                          ? null
                          : { pairingIdx, slot: 'friend2' }
                      )
                    }
                    onClear={() => clearSlot(pairingIdx, 'friend2')}
                    isActive={
                      activePicker?.pairingIdx === pairingIdx &&
                      activePicker?.slot === 'friend2'
                    }
                  />
                </div>

                {/* Friend picker */}
                <AnimatePresence>
                  {activePicker?.pairingIdx === pairingIdx && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.25 }}
                      className="overflow-hidden"
                    >
                      <div className="border-t border-gold/10 pt-4 mb-4">
                        <p className="text-xs text-white/40 font-body mb-3 text-center">
                          Pick a friend
                        </p>
                        <div className="grid grid-cols-3 gap-3">
                          {friends.map((friend) => {
                            const alreadySelected =
                              selectedFriendIds.includes(friend.id) &&
                              pairing[activePicker.slot]?.id !== friend.id;

                            return (
                              <motion.button
                                key={friend.id}
                                whileTap={{ scale: 0.92 }}
                                onClick={() => {
                                  if (!alreadySelected) selectFriend(friend);
                                }}
                                className={cn(
                                  'flex flex-col items-center gap-2 p-3 rounded-lg',
                                  'transition-all duration-200 cursor-pointer',
                                  alreadySelected
                                    ? 'opacity-30 cursor-not-allowed'
                                    : 'hover:bg-white/5'
                                )}
                                disabled={alreadySelected}
                              >
                                <Avatar
                                  name={friend.name}
                                  photoUrl={friend.photo_url}
                                  color={getAvatarColor(friend.sort_order)}
                                  size="md"
                                />
                                <span className="text-xs text-white/70 font-body truncate w-full text-center">
                                  {friend.name}
                                </span>
                              </motion.button>
                            );
                          })}
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Reason inputs */}
                <div className="space-y-3">
                  {REASON_SUITS.map(({ Icon, placeholder }, reasonIdx) => (
                    <div key={reasonIdx} className="flex items-start gap-3">
                      <div className="mt-2.5 shrink-0">
                        <Icon className="w-4 h-4 text-gold/50" />
                      </div>
                      <input
                        type="text"
                        value={pairing.reasons[reasonIdx]}
                        onChange={(e) =>
                          updateReason(pairingIdx, reasonIdx, e.target.value)
                        }
                        placeholder={placeholder}
                        className={cn(
                          'flex-1 bg-night/40 border border-white/10 rounded-lg',
                          'px-3 py-2.5 text-sm font-body text-white/90',
                          'placeholder:text-white/25',
                          'focus:outline-none focus:border-gold/40 focus:ring-1 focus:ring-gold/20',
                          'transition-all duration-200'
                        )}
                      />
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Add another pair */}
      <motion.div
        className="mt-6 flex justify-center"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.3 }}
      >
        <OutlineButton onClick={addPairing}>
          <Plus className="w-4 h-4" />
          Add Another Pair
        </OutlineButton>
      </motion.div>

      {/* Submit button */}
      <motion.div
        className="mt-8 flex justify-center pb-8"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
      >
        <GoldButton
          onClick={handleSubmit}
          disabled={!canSubmit}
          loading={submitting}
          className="w-full sm:w-auto"
        >
          <SuitClub className="w-4 h-4" />
          Show Your Hand
        </GoldButton>
      </motion.div>
    </PageShell>
  );
}

/* ================================================================== */
/*  PairingSlot                                                        */
/* ================================================================== */

function PairingSlot({
  friend,
  onTap,
  onClear,
  isActive,
}: {
  friend: Friend | null;
  onTap: () => void;
  onClear: () => void;
  isActive: boolean;
}) {
  if (friend) {
    return (
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="flex flex-col items-center gap-2 relative"
      >
        <button
          onClick={onClear}
          className="absolute -top-1 -right-1 z-10 w-5 h-5 rounded-full bg-night border border-white/20 flex items-center justify-center hover:border-red-400 hover:text-red-400 text-white/40 transition-colors cursor-pointer"
        >
          <X className="w-3 h-3" />
        </button>
        <Avatar
          name={friend.name}
          photoUrl={friend.photo_url}
          color={getAvatarColor(friend.sort_order)}
          size="lg"
        />
        <span className="text-xs text-white/70 font-body text-center max-w-[80px] truncate">
          {friend.name}
        </span>
      </motion.div>
    );
  }

  return (
    <motion.button
      onClick={onTap}
      whileTap={{ scale: 0.95 }}
      className={cn(
        'flex flex-col items-center gap-2 cursor-pointer'
      )}
    >
      <div
        className={cn(
          'w-16 h-16 rounded-full border-2 border-dashed',
          'flex items-center justify-center',
          'transition-all duration-200',
          isActive
            ? 'border-gold bg-gold/10'
            : 'border-gold/40 hover:border-gold/70'
        )}
      >
        <Plus
          className={cn(
            'w-6 h-6 transition-colors',
            isActive ? 'text-gold' : 'text-gold/40'
          )}
        />
      </div>
      <span className="text-xs text-white/30 font-body">Pick</span>
    </motion.button>
  );
}

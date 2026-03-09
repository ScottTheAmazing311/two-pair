'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { Share2, Crown, Clock, ChevronRight, X } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { getGroupSession } from '@/lib/session';
import { ScenarioIcon } from '@/lib/icons';
import { SCENARIOS, getScenario } from '@/lib/scenarios';
import { getAvatarColor } from '@/lib/utils';
import GoldButton from '@/components/ui/GoldButton';
import Avatar from '@/components/ui/Avatar';
import PageShell from '@/components/layout/PageShell';

type Player = {
  id: string;
  display_name: string;
  friend_id?: string;
  is_host: boolean;
  created_at: string;
};

type Group = {
  id: string;
  name: string;
  join_code: string;
};

type Round = {
  id: string;
  scenario_key: string;
  status: string;
  created_at: string;
};

export default function TablePage({ params }: { params: { groupId: string } }) {
  const router = useRouter();
  const { groupId } = params;

  const [session, setSession] = useState<ReturnType<typeof getGroupSession>>(null);
  const [group, setGroup] = useState<Group | null>(null);
  const [players, setPlayers] = useState<Player[]>([]);
  const [rounds, setRounds] = useState<Round[]>([]);
  const [loading, setLoading] = useState(true);
  const [showScenarioPicker, setShowScenarioPicker] = useState(false);
  const [creatingRound, setCreatingRound] = useState(false);
  const [copied, setCopied] = useState(false);

  // Check session on mount
  useEffect(() => {
    const s = getGroupSession(groupId);
    if (!s) {
      router.push('/');
      return;
    }
    setSession(s);
  }, [groupId, router]);

  // Fetch group data
  const fetchData = useCallback(async () => {
    if (!session) return;

    const [groupRes, playersRes, roundsRes] = await Promise.all([
      supabase.from('tp_groups').select('*').eq('id', groupId).single(),
      supabase
        .from('tp_players')
        .select('*')
        .eq('group_id', groupId)
        .order('created_at'),
      supabase
        .from('tp_rounds')
        .select('*')
        .eq('group_id', groupId)
        .order('created_at', { ascending: false }),
    ]);

    if (groupRes.data) setGroup(groupRes.data);
    if (playersRes.data) setPlayers(playersRes.data);
    if (roundsRes.data) setRounds(roundsRes.data);

    setLoading(false);
  }, [groupId, session]);

  useEffect(() => {
    if (session) fetchData();
  }, [session, fetchData]);

  // Real-time subscription for players
  useEffect(() => {
    if (!session) return;

    const playersChannel = supabase
      .channel(`table-players-${groupId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'tp_players',
          filter: `group_id=eq.${groupId}`,
        },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            setPlayers((prev) => {
              const exists = prev.some((p) => p.id === (payload.new as Player).id);
              if (exists) return prev;
              return [...prev, payload.new as Player];
            });
          } else if (payload.eventType === 'DELETE') {
            setPlayers((prev) =>
              prev.filter((p) => p.id !== (payload.old as Player).id)
            );
          } else if (payload.eventType === 'UPDATE') {
            setPlayers((prev) =>
              prev.map((p) =>
                p.id === (payload.new as Player).id ? (payload.new as Player) : p
              )
            );
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(playersChannel);
    };
  }, [groupId, session]);

  // Real-time subscription for rounds
  useEffect(() => {
    if (!session) return;

    const roundsChannel = supabase
      .channel(`table-rounds-${groupId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'tp_rounds',
          filter: `group_id=eq.${groupId}`,
        },
        (payload) => {
          const newRound = payload.new as Round;
          setRounds((prev) => [newRound, ...prev]);

          // Auto-navigate to the round page for non-hosts
          if (!session?.isHost) {
            router.push(`/table/${groupId}/round`);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(roundsChannel);
    };
  }, [groupId, session, router]);

  async function handleCopyLink() {
    if (!group) return;
    const link = `${window.location.origin}/join/${group.join_code}`;
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback: prompt
      window.prompt('Copy this invite link:', link);
    }
  }

  async function handleStartRound(scenarioKey: string) {
    if (!session || creatingRound) return;

    setCreatingRound(true);

    try {
      const res = await fetch('/api/rounds', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          groupId,
          scenarioKey,
          playerToken: session.playerToken,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        console.error('Failed to start round:', data.error);
        setCreatingRound(false);
        return;
      }

      setShowScenarioPicker(false);
      router.push(`/table/${groupId}/round`);
    } catch (err) {
      console.error('Error starting round:', err);
      setCreatingRound(false);
    }
  }

  // Loading state
  if (loading || !session) {
    return (
      <PageShell felt>
        <div className="flex flex-col items-center gap-6 pt-12">
          <div className="w-48 h-8 rounded bg-night-lighter animate-pulse" />
          <div className="w-32 h-5 rounded bg-night-lighter animate-pulse" />
          <div className="w-full space-y-3 mt-8">
            {[...Array(3)].map((_, i) => (
              <div
                key={i}
                className="h-14 rounded-lg bg-night-lighter animate-pulse"
                style={{ animationDelay: `${i * 150}ms` }}
              />
            ))}
          </div>
        </div>
      </PageShell>
    );
  }

  const previousRounds = rounds.filter((r) => r.status !== 'open');
  const activeRound = rounds.find((r) => r.status === 'open');

  return (
    <PageShell felt>
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="flex flex-col items-center gap-1 pt-6 pb-2"
      >
        <h1 className="font-display text-3xl sm:text-4xl text-gold text-center">
          {group?.name ?? 'The Table'}
        </h1>
        <p className="text-white/40 text-sm tracking-wide uppercase font-body">
          The Table
        </p>
      </motion.div>

      {/* Share button */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2 }}
        className="flex justify-center mb-8"
      >
        <button
          onClick={handleCopyLink}
          className="
            inline-flex items-center gap-2 px-4 py-2 rounded-lg
            bg-night-lighter text-white/50 hover:text-gold
            hover:bg-night-light border border-white/5 hover:border-gold/30
            transition-all duration-200 text-sm font-body
          "
        >
          <Share2 className="w-4 h-4" />
          {copied ? 'Link copied!' : 'Share invite link'}
        </button>
      </motion.div>

      {/* Active round banner */}
      <AnimatePresence>
        {activeRound && (
          <motion.button
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            onClick={() => router.push(`/table/${groupId}/round`)}
            className="
              w-full mb-6 px-4 py-3 rounded-lg
              bg-gold/10 border border-gold/30
              flex items-center gap-3
              text-left transition-all duration-200
              hover:bg-gold/15 hover:border-gold/50
            "
          >
            <div className="w-8 h-8 rounded-full bg-gold/20 flex items-center justify-center">
              <ScenarioIcon icon={getScenario(activeRound.scenario_key)?.icon ?? 'sparkles'} className="w-4 h-4 text-gold" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-gold text-sm font-semibold font-body">
                Round in progress
              </p>
              <p className="text-white/40 text-xs font-body truncate">
                {getScenario(activeRound.scenario_key)?.title ?? 'Unknown'}
              </p>
            </div>
            <ChevronRight className="w-4 h-4 text-gold/60 shrink-0" />
          </motion.button>
        )}
      </AnimatePresence>

      {/* Seated Players */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.25, duration: 0.4 }}
        className="mb-8"
      >
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-display text-lg text-white/80">
            Seated Players
          </h2>
          <span className="text-white/30 text-xs font-body">
            {players.length} {players.length === 1 ? 'player' : 'players'}
          </span>
        </div>

        <div className="space-y-2">
          <AnimatePresence initial={false}>
            {players.map((player, index) => (
              <motion.div
                key={player.id}
                initial={{ opacity: 0, x: -20, height: 0 }}
                animate={{ opacity: 1, x: 0, height: 'auto' }}
                exit={{ opacity: 0, x: 20, height: 0 }}
                transition={{
                  type: 'spring',
                  stiffness: 300,
                  damping: 25,
                  delay: index * 0.05,
                }}
                className="flex items-center gap-3 px-4 py-3 rounded-lg bg-night-lighter"
              >
                <Avatar
                  name={player.display_name}
                  color={getAvatarColor(index)}
                  size="sm"
                />
                <span className="font-body text-sm text-white/80 flex-1 min-w-0 truncate">
                  {player.display_name}
                  {player.id === session.playerId && (
                    <span className="text-white/30 ml-1">(you)</span>
                  )}
                </span>
                {player.is_host && (
                  <Crown className="w-4 h-4 text-gold shrink-0" />
                )}
                <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </motion.div>

      {/* Host: Start a Round */}
      {session.isHost && !activeRound && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4, duration: 0.4 }}
          className="mb-8"
        >
          <GoldButton
            onClick={() => setShowScenarioPicker(true)}
            className="w-full text-base py-4"
          >
            Start a Round
          </GoldButton>
        </motion.div>
      )}

      {/* Scenario Picker Modal */}
      <AnimatePresence>
        {showScenarioPicker && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center"
          >
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => !creatingRound && setShowScenarioPicker(false)}
              className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            />

            {/* Sheet */}
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
              className="
                relative z-10 w-full max-w-lg
                max-h-[85vh] overflow-y-auto
                bg-night-light rounded-t-2xl sm:rounded-2xl
                border border-white/5
                p-5 pb-8
              "
            >
              <div className="flex items-center justify-between mb-5">
                <h2 className="font-display text-xl text-gold">
                  Pick a Scenario
                </h2>
                <button
                  onClick={() => !creatingRound && setShowScenarioPicker(false)}
                  className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center text-white/40 hover:text-white/70 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {SCENARIOS.map((scenario, index) => (
                  <motion.button
                    key={scenario.key}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.03, duration: 0.3 }}
                    onClick={() => handleStartRound(scenario.key)}
                    disabled={creatingRound}
                    className="
                      flex items-start gap-3 p-4 rounded-lg text-left
                      bg-night border border-white/5
                      hover:border-gold/30 hover:bg-gold/5
                      transition-all duration-200
                      disabled:opacity-50 disabled:cursor-not-allowed
                    "
                  >
                    <div className="w-10 h-10 rounded-lg bg-felt/50 flex items-center justify-center shrink-0">
                      <ScenarioIcon
                        icon={scenario.icon}
                        className="w-5 h-5 text-gold"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="font-body text-sm font-semibold text-white/90">
                        {scenario.title}
                      </p>
                      <p className="font-body text-xs text-white/40 mt-0.5 leading-relaxed">
                        {scenario.desc}
                      </p>
                    </div>
                  </motion.button>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Previous Rounds */}
      {previousRounds.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5, duration: 0.4 }}
        >
          <h2 className="font-display text-lg text-white/80 mb-3">
            Previous Rounds
          </h2>
          <div className="space-y-2">
            {previousRounds.map((round) => {
              const scenario = getScenario(round.scenario_key);
              return (
                <button
                  key={round.id}
                  onClick={() =>
                    router.push(`/table/${groupId}/reveal?roundId=${round.id}`)
                  }
                  className="
                    w-full flex items-center gap-3 px-4 py-3 rounded-lg
                    bg-night-lighter hover:bg-night-light
                    border border-transparent hover:border-white/10
                    transition-all duration-200 text-left
                  "
                >
                  <div className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center">
                    <ScenarioIcon
                      icon={scenario?.icon ?? 'sparkles'}
                      className="w-4 h-4 text-white/40"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-body text-sm text-white/70 truncate">
                      {scenario?.title ?? 'Unknown'}
                    </p>
                    <p className="font-body text-xs text-white/30 flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {new Date(round.created_at).toLocaleDateString(undefined, {
                        month: 'short',
                        day: 'numeric',
                      })}
                    </p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-white/20 shrink-0" />
                </button>
              );
            })}
          </div>
        </motion.div>
      )}

      {/* Bottom padding for mobile */}
      <div className="h-8" />
    </PageShell>
  );
}

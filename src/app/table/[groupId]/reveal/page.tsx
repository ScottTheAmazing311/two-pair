'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import {
  SuitSpade,
  SuitHeart,
  SuitDiamond,
  SuitClub,
  ScenarioIcon,
} from '@/lib/icons';
import { getScenario } from '@/lib/scenarios';
import GoldButton from '@/components/ui/GoldButton';
import OutlineButton from '@/components/ui/OutlineButton';
import Avatar from '@/components/ui/Avatar';
import ReactionBar from '@/components/ui/ReactionBar';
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

interface PairingData {
  id: string;
  friend1: Friend;
  friend2: Friend;
  reason_1: string | null;
  reason_2: string | null;
  reason_3: string | null;
  sort_order: number;
}

interface SubmissionData {
  id: string;
  round_id: string;
  player: {
    id: string;
    display_name: string;
    sort_order: number;
  };
  pairings: PairingData[];
}

/* ------------------------------------------------------------------ */
/*  Suit bullets for reasons                                           */
/* ------------------------------------------------------------------ */

const REASON_SUITS = [SuitSpade, SuitHeart, SuitDiamond];

/* ------------------------------------------------------------------ */
/*  Component                                                          */
/* ------------------------------------------------------------------ */

export default function RevealPage() {
  const params = useParams();
  const router = useRouter();
  const groupId = params.groupId as string;

  const [session, setSession] = useState<PlayerSession | null>(null);
  const [submissions, setSubmissions] = useState<SubmissionData[]>([]);
  const [scenarioKey, setScenarioKey] = useState<string>('');
  const [reactions, setReactions] = useState<
    Record<string, Record<string, number>>
  >({});
  const [myReactions, setMyReactions] = useState<Record<string, string[]>>({});
  const [flippedCards, setFlippedCards] = useState<Set<number>>(new Set());
  const [loading, setLoading] = useState(true);
  const roundIdRef = useRef<string | null>(null);

  /* ---------------------------------------------------------------- */
  /*  Bootstrap                                                        */
  /* ---------------------------------------------------------------- */

  useEffect(() => {
    const sess = getGroupSession(groupId);
    if (!sess) {
      router.replace(`/join?group=${groupId}`);
      return;
    }
    setSession(sess);

    async function init() {
      // Fetch most recent revealed round
      const { data: roundData } = await supabase
        .from('tp_rounds')
        .select('*')
        .eq('group_id', groupId)
        .eq('status', 'revealed')
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      if (!roundData) {
        router.replace(`/table/${groupId}`);
        return;
      }

      roundIdRef.current = roundData.id;
      setScenarioKey(roundData.scenario_key);

      // Fetch submissions with pairings
      const { data: subData } = await supabase
        .from('tp_submissions')
        .select(
          '*, player:tp_players(*), pairings:tp_pairings(*, friend1:tp_friends!friend_1_id(*), friend2:tp_friends!friend_2_id(*))'
        )
        .eq('round_id', roundData.id);

      if (subData) {
        // Sort pairings within each submission
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const sorted = subData.map((sub: any) => ({
          ...sub,
          pairings: [...(sub.pairings || [])].sort(
            (a: PairingData, b: PairingData) => a.sort_order - b.sort_order
          ),
        })) as SubmissionData[];
        setSubmissions(sorted);

        // Collect all pairing IDs for reaction fetch
        const allPairingIds = sorted.flatMap((s) =>
          s.pairings.map((p) => p.id)
        );

        if (allPairingIds.length > 0) {
          // Fetch reactions
          const { data: reactionData } = await supabase
            .from('tp_reactions')
            .select('*')
            .in('pairing_id', allPairingIds);

          if (reactionData) {
            const reactionMap: Record<string, Record<string, number>> = {};
            const myMap: Record<string, string[]> = {};

            for (const r of reactionData) {
              if (!reactionMap[r.pairing_id]) reactionMap[r.pairing_id] = {};
              reactionMap[r.pairing_id][r.reaction_type] =
                (reactionMap[r.pairing_id][r.reaction_type] || 0) + 1;

              if (r.player_id === sess?.playerId) {
                if (!myMap[r.pairing_id]) myMap[r.pairing_id] = [];
                myMap[r.pairing_id].push(r.reaction_type);
              }
            }
            setReactions(reactionMap);
            setMyReactions(myMap);
          }
        }
      }

      setLoading(false);

      // Stagger card flips
      if (subData) {
        subData.forEach((_: unknown, idx: number) => {
          setTimeout(() => {
            setFlippedCards((prev) => {
              const next = new Set(Array.from(prev));
              next.add(idx);
              return next;
            });
          }, 600 + idx * 300);
        });
      }
    }

    init();
  }, [groupId, router]);

  /* ---------------------------------------------------------------- */
  /*  Real-time: reactions                                             */
  /* ---------------------------------------------------------------- */

  useEffect(() => {
    if (!roundIdRef.current) return;

    // We subscribe to all reaction changes to keep counts live
    const channel = supabase
      .channel(`reactions-${roundIdRef.current}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'tp_reactions',
        },
        async () => {
          // Re-fetch all reactions for this round's pairings
          const allPairingIds = submissions.flatMap((s) =>
            s.pairings.map((p) => p.id)
          );
          if (allPairingIds.length === 0) return;

          const { data: reactionData } = await supabase
            .from('tp_reactions')
            .select('*')
            .in('pairing_id', allPairingIds);

          if (reactionData) {
            const reactionMap: Record<string, Record<string, number>> = {};
            const myMap: Record<string, string[]> = {};

            for (const r of reactionData) {
              if (!reactionMap[r.pairing_id]) reactionMap[r.pairing_id] = {};
              reactionMap[r.pairing_id][r.reaction_type] =
                (reactionMap[r.pairing_id][r.reaction_type] || 0) + 1;

              if (r.player_id === session?.playerId) {
                if (!myMap[r.pairing_id]) myMap[r.pairing_id] = [];
                myMap[r.pairing_id].push(r.reaction_type);
              }
            }
            setReactions(reactionMap);
            setMyReactions(myMap);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [submissions, session?.playerId]);

  /* ---------------------------------------------------------------- */
  /*  Handle reaction toggle                                           */
  /* ---------------------------------------------------------------- */

  const handleReactionToggle = useCallback(
    async (pairingId: string, reactionType: string) => {
      if (!session) return;

      // Optimistic update
      setMyReactions((prev) => {
        const current = prev[pairingId] || [];
        const has = current.includes(reactionType);
        return {
          ...prev,
          [pairingId]: has
            ? current.filter((r) => r !== reactionType)
            : [...current, reactionType],
        };
      });

      setReactions((prev) => {
        const pairingReactions = { ...(prev[pairingId] || {}) };
        const myList = myReactions[pairingId] || [];
        const has = myList.includes(reactionType);

        pairingReactions[reactionType] = Math.max(
          0,
          (pairingReactions[reactionType] || 0) + (has ? -1 : 1)
        );

        return { ...prev, [pairingId]: pairingReactions };
      });

      try {
        await fetch('/api/reactions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            pairingId,
            playerToken: session.playerToken,
            reactionType,
          }),
        });
      } catch (err) {
        console.error('Reaction toggle error:', err);
      }
    },
    [session, myReactions]
  );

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

  const scenario = getScenario(scenarioKey);

  /* ---------------------------------------------------------------- */
  /*  Render: reveal feed                                              */
  /* ---------------------------------------------------------------- */

  return (
    <PageShell felt>
      {/* Header */}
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

      {/* Host actions */}
      {session?.isHost && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="flex justify-center mb-6"
        >
          <GoldButton onClick={() => router.push(`/table/${groupId}`)}>
            <SuitSpade className="w-4 h-4" />
            New Round
          </GoldButton>
        </motion.div>
      )}

      {/* Submission cards */}
      <div className="space-y-6">
        {submissions.map((submission, subIdx) => {
          const isFlipped = flippedCards.has(subIdx);

          return (
            <div
              key={submission.id}
              className="perspective-[1200px]"
            >
              <motion.div
                initial={{ rotateY: 180 }}
                animate={{ rotateY: isFlipped ? 0 : 180 }}
                transition={{
                  duration: 0.6,
                  ease: [0.23, 1, 0.32, 1],
                }}
                style={{ transformStyle: 'preserve-3d' }}
                className="relative"
              >
                {/* Card front (revealed content) */}
                <div
                  className={cn(
                    'rounded-xl border border-gold/15 overflow-hidden',
                    '[backface-visibility:hidden]'
                  )}
                  style={{
                    background:
                      'linear-gradient(135deg, #161b22 0%, #0d1117 100%)',
                  }}
                >
                  {/* Player header */}
                  <div className="flex items-center gap-3 px-5 py-4 border-b border-white/5">
                    <Avatar
                      name={submission.player.display_name}
                      color={getAvatarColor(submission.player.sort_order)}
                      size="sm"
                    />
                    <span className="font-body text-sm text-white/80">
                      {submission.player.display_name}
                    </span>
                    <span className="text-white/30 text-xs font-body">played</span>
                    {scenario && (
                      <span className="flex items-center gap-1 text-gold/60 text-xs font-body">
                        <ScenarioIcon
                          icon={scenario.icon}
                          className="w-3.5 h-3.5"
                        />
                        {scenario.title}
                      </span>
                    )}
                  </div>

                  {/* Pairings */}
                  <div className="divide-y divide-white/5">
                    {submission.pairings.map((pairing, pIdx) => {
                      const reasons = [
                        pairing.reason_1,
                        pairing.reason_2,
                        pairing.reason_3,
                      ].filter(Boolean) as string[];

                      return (
                        <motion.div
                          key={pairing.id}
                          initial={{ opacity: 0, y: 10 }}
                          animate={
                            isFlipped
                              ? { opacity: 1, y: 0 }
                              : { opacity: 0, y: 10 }
                          }
                          transition={{ delay: isFlipped ? 0.3 + pIdx * 0.15 : 0 }}
                          className="px-5 py-4"
                        >
                          {/* Paired friends */}
                          <div className="flex items-center justify-center gap-4 mb-4">
                            <div className="flex flex-col items-center gap-1.5">
                              <Avatar
                                name={pairing.friend1.name}
                                photoUrl={pairing.friend1.photo_url}
                                color={getAvatarColor(pairing.friend1.sort_order)}
                                size="md"
                              />
                              <span className="text-xs text-white/70 font-body max-w-[80px] truncate text-center">
                                {pairing.friend1.name}
                              </span>
                            </div>

                            <span className="font-display text-xl text-gold select-none">
                              &amp;
                            </span>

                            <div className="flex flex-col items-center gap-1.5">
                              <Avatar
                                name={pairing.friend2.name}
                                photoUrl={pairing.friend2.photo_url}
                                color={getAvatarColor(pairing.friend2.sort_order)}
                                size="md"
                              />
                              <span className="text-xs text-white/70 font-body max-w-[80px] truncate text-center">
                                {pairing.friend2.name}
                              </span>
                            </div>
                          </div>

                          {/* Reasons with suit icons */}
                          {reasons.length > 0 && (
                            <div className="space-y-2 mb-4">
                              {reasons.map((reason, rIdx) => {
                                const SuitIcon = REASON_SUITS[rIdx] || SuitSpade;
                                return (
                                  <div
                                    key={rIdx}
                                    className="flex items-start gap-2.5"
                                  >
                                    <SuitIcon className="w-3.5 h-3.5 text-gold/40 mt-0.5 shrink-0" />
                                    <p className="text-sm text-white/60 font-body leading-relaxed">
                                      {reason}
                                    </p>
                                  </div>
                                );
                              })}
                            </div>
                          )}

                          {/* Reaction bar */}
                          <ReactionBar
                            pairingId={pairing.id}
                            reactions={reactions[pairing.id] || {}}
                            myReactions={myReactions[pairing.id] || []}
                            onToggle={(type) =>
                              handleReactionToggle(pairing.id, type)
                            }
                          />
                        </motion.div>
                      );
                    })}
                  </div>
                </div>

                {/* Card back (face-down state) */}
                <div
                  className={cn(
                    'absolute inset-0 card-back rounded-xl',
                    'flex items-center justify-center',
                    '[backface-visibility:hidden]',
                    '[transform:rotateY(180deg)]'
                  )}
                >
                  <div className="grid grid-cols-2 gap-3 opacity-30">
                    <SuitSpade className="w-8 h-8 text-gold" />
                    <SuitHeart className="w-8 h-8 text-gold" />
                    <SuitDiamond className="w-8 h-8 text-gold" />
                    <SuitClub className="w-8 h-8 text-gold" />
                  </div>
                </div>
              </motion.div>
            </div>
          );
        })}
      </div>

      {/* Back to table */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: submissions.length * 0.3 + 0.8 }}
        className="flex justify-center mt-8 pb-8"
      >
        <OutlineButton onClick={() => router.push(`/table/${groupId}`)}>
          <ArrowLeft className="w-4 h-4" />
          Back to Table
        </OutlineButton>
      </motion.div>
    </PageShell>
  );
}

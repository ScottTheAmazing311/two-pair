import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

export async function POST(request: Request) {
  try {
    const { roundId, playerToken, pairings } = await request.json();

    if (!roundId || !playerToken || !pairings || !Array.isArray(pairings)) {
      return NextResponse.json(
        { error: 'roundId, playerToken, and pairings are required' },
        { status: 400 }
      );
    }

    // Look up player by token
    const { data: player, error: playerError } = await supabase
      .from('tp_players')
      .select('id')
      .eq('player_token', playerToken)
      .single();

    if (playerError || !player) {
      return NextResponse.json(
        { error: 'Player not found' },
        { status: 404 }
      );
    }

    // Insert submission
    const { data: submission, error: submissionError } = await supabase
      .from('tp_submissions')
      .insert({
        round_id: roundId,
        player_id: player.id,
      })
      .select('id')
      .single();

    if (submissionError) {
      // Check for unique constraint violation (already submitted)
      if (submissionError.code === '23505') {
        return NextResponse.json(
          { error: 'You have already submitted for this round' },
          { status: 409 }
        );
      }
      console.error('Submission error:', submissionError);
      return NextResponse.json(
        { error: 'Failed to create submission' },
        { status: 500 }
      );
    }

    // Insert pairings
    const pairingRows = pairings.map(
      (p: { friend1Id: string; friend2Id: string; reasons: string[] }, i: number) => ({
        submission_id: submission.id,
        friend_1_id: p.friend1Id,
        friend_2_id: p.friend2Id,
        reason_1: p.reasons[0] || null,
        reason_2: p.reasons[1] || null,
        reason_3: p.reasons[2] || null,
        sort_order: i,
      })
    );

    const { error: pairingsError } = await supabase
      .from('tp_pairings')
      .insert(pairingRows);

    if (pairingsError) {
      console.error('Pairings error:', pairingsError);
      return NextResponse.json(
        { error: 'Failed to save pairings' },
        { status: 500 }
      );
    }

    return NextResponse.json({ submissionId: submission.id });
  } catch (error) {
    console.error('Unexpected error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

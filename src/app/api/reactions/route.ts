import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

export async function POST(request: Request) {
  try {
    const { pairingId, playerToken, reactionType } = await request.json();

    if (!pairingId || !playerToken || !reactionType) {
      return NextResponse.json(
        { error: 'pairingId, playerToken, and reactionType are required' },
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

    // Try to insert the reaction
    const { error: insertError } = await supabase
      .from('tp_reactions')
      .insert({
        pairing_id: pairingId,
        player_id: player.id,
        reaction_type: reactionType,
      });

    // If unique violation, delete it instead (toggle behavior)
    if (insertError && insertError.code === '23505') {
      const { error: deleteError } = await supabase
        .from('tp_reactions')
        .delete()
        .eq('pairing_id', pairingId)
        .eq('player_id', player.id)
        .eq('reaction_type', reactionType);

      if (deleteError) {
        console.error('Reaction delete error:', deleteError);
        return NextResponse.json(
          { error: 'Failed to remove reaction' },
          { status: 500 }
        );
      }

      return NextResponse.json({ action: 'removed' });
    }

    if (insertError) {
      console.error('Reaction insert error:', insertError);
      return NextResponse.json(
        { error: 'Failed to add reaction' },
        { status: 500 }
      );
    }

    return NextResponse.json({ action: 'added' });
  } catch (error) {
    console.error('Unexpected error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

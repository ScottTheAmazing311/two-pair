import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

export async function POST(request: Request) {
  try {
    const { groupId, scenarioKey, playerToken } = await request.json();

    if (!groupId || !scenarioKey || !playerToken) {
      return NextResponse.json(
        { error: 'groupId, scenarioKey, and playerToken are required' },
        { status: 400 }
      );
    }

    // Verify player is host
    const { data: player, error: playerError } = await supabase
      .from('tp_players')
      .select('id, is_host')
      .eq('player_token', playerToken)
      .eq('group_id', groupId)
      .single();

    if (playerError || !player) {
      return NextResponse.json(
        { error: 'Player not found' },
        { status: 404 }
      );
    }

    if (!player.is_host) {
      return NextResponse.json(
        { error: 'Only the host can create rounds' },
        { status: 403 }
      );
    }

    // Insert round
    const { data: round, error: roundError } = await supabase
      .from('tp_rounds')
      .insert({
        group_id: groupId,
        scenario_key: scenarioKey,
        status: 'open',
      })
      .select('id')
      .single();

    if (roundError) {
      console.error('Round creation error:', roundError);
      return NextResponse.json(
        { error: 'Failed to create round' },
        { status: 500 }
      );
    }

    return NextResponse.json({ roundId: round.id });
  } catch (error) {
    console.error('Unexpected error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const { roundId, playerToken } = await request.json();

    if (!roundId || !playerToken) {
      return NextResponse.json(
        { error: 'roundId and playerToken are required' },
        { status: 400 }
      );
    }

    // Look up the round to get its group_id
    const { data: round, error: roundError } = await supabase
      .from('tp_rounds')
      .select('id, group_id')
      .eq('id', roundId)
      .single();

    if (roundError || !round) {
      return NextResponse.json(
        { error: 'Round not found' },
        { status: 404 }
      );
    }

    // Verify player is host of this group
    const { data: player, error: playerError } = await supabase
      .from('tp_players')
      .select('id, is_host')
      .eq('player_token', playerToken)
      .eq('group_id', round.group_id)
      .single();

    if (playerError || !player) {
      return NextResponse.json(
        { error: 'Player not found' },
        { status: 404 }
      );
    }

    if (!player.is_host) {
      return NextResponse.json(
        { error: 'Only the host can reveal rounds' },
        { status: 403 }
      );
    }

    // Update round status
    const { error: updateError } = await supabase
      .from('tp_rounds')
      .update({ status: 'revealed' })
      .eq('id', roundId);

    if (updateError) {
      console.error('Round update error:', updateError);
      return NextResponse.json(
        { error: 'Failed to reveal round' },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Unexpected error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

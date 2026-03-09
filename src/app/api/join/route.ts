import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { generateToken } from '@/lib/utils';

export async function POST(request: Request) {
  try {
    const { joinCode, friendId, displayName } = await request.json();

    if (!joinCode || !displayName) {
      return NextResponse.json(
        { error: 'Join code and display name are required' },
        { status: 400 }
      );
    }

    // Look up group by join code
    const { data: group, error: groupError } = await supabase
      .from('tp_groups')
      .select('id')
      .eq('join_code', joinCode.toUpperCase())
      .single();

    if (groupError || !group) {
      return NextResponse.json(
        { error: 'Invalid join code' },
        { status: 404 }
      );
    }

    // Create player entry
    const playerToken = generateToken();

    const { data: player, error: playerError } = await supabase
      .from('tp_players')
      .insert({
        group_id: group.id,
        friend_id: friendId || null,
        display_name: displayName,
        player_token: playerToken,
        is_host: false,
      })
      .select('id')
      .single();

    if (playerError) {
      console.error('Player creation error:', playerError);
      return NextResponse.json(
        { error: 'Failed to join group' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      groupId: group.id,
      playerId: player.id,
      playerToken,
      displayName,
    });
  } catch (error) {
    console.error('Unexpected error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

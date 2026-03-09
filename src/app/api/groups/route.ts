import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { generateJoinCode, generateToken, getAvatarColor } from '@/lib/utils';

export async function POST(request: Request) {
  try {
    const { name, friends } = await request.json();

    if (!name || !friends || !Array.isArray(friends) || friends.length === 0) {
      return NextResponse.json(
        { error: 'Name and at least one friend are required' },
        { status: 400 }
      );
    }

    const joinCode = generateJoinCode();
    const hostToken = generateToken();

    // Create the group
    const { data: group, error: groupError } = await supabase
      .from('tp_groups')
      .insert({ name, join_code: joinCode, host_token: hostToken })
      .select('id')
      .single();

    if (groupError) {
      console.error('Group creation error:', groupError);
      return NextResponse.json(
        { error: 'Failed to create group' },
        { status: 500 }
      );
    }

    // Insert friends with auto-assigned colors
    const friendRows = friends.map((f: { name: string; photoUrl?: string }, i: number) => ({
      group_id: group.id,
      name: f.name,
      photo_url: f.photoUrl || null,
      color: getAvatarColor(i),
      sort_order: i,
    }));

    const { error: friendsError } = await supabase
      .from('tp_friends')
      .insert(friendRows);

    if (friendsError) {
      console.error('Friends creation error:', friendsError);
      return NextResponse.json(
        { error: 'Failed to add friends' },
        { status: 500 }
      );
    }

    // Create host player entry
    const playerToken = generateToken();

    const { data: player, error: playerError } = await supabase
      .from('tp_players')
      .insert({
        group_id: group.id,
        display_name: 'Host',
        player_token: playerToken,
        is_host: true,
      })
      .select('id')
      .single();

    if (playerError) {
      console.error('Player creation error:', playerError);
      return NextResponse.json(
        { error: 'Failed to create host player' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      groupId: group.id,
      joinCode,
      hostToken,
      playerId: player.id,
      playerToken,
    });
  } catch (error) {
    console.error('Unexpected error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

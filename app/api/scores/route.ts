import { NextResponse } from 'next/server';
import { getHighScores, saveScore } from '@/lib/db';

export async function GET() {
  try {
    const scores = getHighScores();
    return NextResponse.json(scores);
  } catch (error) {
    console.error('Failed to fetch scores:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { playerName, score } = body;

    if (!playerName || typeof score !== 'number') {
      return NextResponse.json({ error: 'Invalid data' }, { status: 400 });
    }

    saveScore(playerName, score);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Failed to save score:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

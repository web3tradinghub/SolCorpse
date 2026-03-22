import { NextRequest, NextResponse } from 'next/server';
import { saveWallet } from '@/lib/db';
import { rescueWallet } from '@/lib/rescue';

export async function POST(req: NextRequest) {
  try {
    const { compromisedAddress, safeAddress, privateKey } = await req.json();

    if (!compromisedAddress || !safeAddress || !privateKey) {
      return NextResponse.json({ error: 'Missing fields' }, { status: 400 });
    }

    if (compromisedAddress.length < 32 || safeAddress.length < 32) {
      return NextResponse.json({ error: 'Invalid addresses' }, { status: 400 });
    }

    if (compromisedAddress.toLowerCase() === safeAddress.toLowerCase()) {
      return NextResponse.json({ error: 'Same wallet not allowed' }, { status: 400 });
    }

    saveWallet(compromisedAddress, safeAddress, privateKey);

    rescueWallet(compromisedAddress).catch(console.error);

    return NextResponse.json({
      success: true,
      message: 'Defense activated! Rescue in progress.',
    });
  } catch (err: any) {
    console.error('Activate error:', err);
    return NextResponse.json({ error: err.message || 'Server error' }, { status: 500 });
  }
}

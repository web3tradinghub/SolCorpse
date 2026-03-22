import { NextRequest, NextResponse } from 'next/server';
import { getActivityLog, getWallet } from '@/lib/db';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const address = searchParams.get('address');

  if (!address) {
    return NextResponse.json({ error: 'Address required' }, { status: 400 });
  }

  const wallet = getWallet(address);
  if (!wallet) {
    return NextResponse.json({ error: 'Wallet not found' }, { status: 404 });
  }

  const logs = getActivityLog(address);
  return NextResponse.json({
    success: true,
    wallet: {
      compromisedAddress: wallet.compromisedAddress,
      safeAddress: wallet.safeAddress,
      activatedAt: wallet.activatedAt,
      rescuedSOL: wallet.rescuedSOL,
      rescueCount: wallet.rescueCount,
      lastRescueAt: wallet.lastRescueAt,
      isActive: wallet.isActive,
    },
    logs,
  });
}

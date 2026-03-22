import { NextRequest, NextResponse } from 'next/server';
import { getAllActiveWallets } from '@/lib/db';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const address = searchParams.get('address');

  if (!address) {
    return NextResponse.json({ isActivated: false });
  }

  // Check karo kya yeh address kisi activated wallet ka safe wallet hai
  const allWallets = getAllActiveWallets();
  const found = allWallets.find(
    w => w.safeAddress.toLowerCase() === address.toLowerCase()
  );

  if (found) {
    return NextResponse.json({
      isActivated: true,
      compromisedAddress: found.compromisedAddress,
    });
  }

  return NextResponse.json({ isActivated: false });
}

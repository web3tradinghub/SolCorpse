import { NextResponse } from 'next/server';

export async function GET() {
  try {
    const res = await fetch(
      'https://api.coingecko.com/api/v3/simple/price?ids=solana&vs_currencies=usd',
      { next: { revalidate: 60 } }
    );
    const data = await res.json();
    const price = data.solana.usd;
    const activationFeeSOL = 20 / price;

    return NextResponse.json({
      success: true,
      solPrice: price,
      activationFeeSOL: parseFloat(activationFeeSOL.toFixed(4)),
      activationFeeUSD: 20,
    });
  } catch {
    return NextResponse.json({
      success: true,
      solPrice: 130,
      activationFeeSOL: parseFloat((20 / 130).toFixed(4)),
      activationFeeUSD: 20,
    });
  }
}

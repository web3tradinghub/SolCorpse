import { NextRequest, NextResponse } from 'next/server';
import { getWallet } from '@/lib/db';
import { rescueWallet } from '@/lib/rescue';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const transactions = Array.isArray(body) ? body : [body];

    for (const tx of transactions) {
      const accounts: string[] = [];

      if (tx.accountData) {
        tx.accountData.forEach((a: any) => {
          if (a.account) accounts.push(a.account);
        });
      }

      if (tx.nativeTransfers) {
        tx.nativeTransfers.forEach((t: any) => {
          if (t.toUserAccount) accounts.push(t.toUserAccount);
          if (t.fromUserAccount) accounts.push(t.fromUserAccount);
        });
      }

      if (tx.tokenTransfers) {
        tx.tokenTransfers.forEach((t: any) => {
          if (t.toUserAccount) accounts.push(t.toUserAccount);
        });
      }

      for (const account of accounts) {
        const wallet = getWallet(account);
        if (wallet && wallet.isActive) {
          console.log(`\n🚨 WEBHOOK: ${account.slice(0, 10)}... — rescuing!`);
          rescueWallet(account).catch(console.error);
        }
      }
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function GET() {
  return NextResponse.json({ status: 'SolCorpse webhook active' });
}

import {
  Connection,
  Keypair,
  PublicKey,
  Transaction,
  SystemProgram,
  LAMPORTS_PER_SOL,
  sendAndConfirmTransaction,
  ComputeBudgetProgram,
} from '@solana/web3.js';
import {
  getAssociatedTokenAddress,
  createTransferInstruction,
  getAccount,
  TOKEN_PROGRAM_ID,
  createAssociatedTokenAccountInstruction,
} from '@solana/spl-token';
import bs58 from 'bs58';
import {
  decrypt,
  getWallet,
  logActivity,
  updateRescueStats,
  getAllActiveWallets,
} from './db';

// ============================================
// PLATFORM CONFIG
// ============================================
const PLATFORM_CUT_PERCENT = 10; // 10% humara, 90% user ka
const ACTIVATION_FEE_SOL = 0.05; // one-time activation fee
const RPC_URL = process.env.SOLANA_RPC_URL || 'https://api.mainnet-beta.solana.com';
const PLATFORM_PRIVATE_KEY = process.env.PLATFORM_PRIVATE_KEY || '';
const PLATFORM_WALLET = process.env.PLATFORM_WALLET_ADDRESS || '';

// ============================================
// JITO TIP ACCOUNTS — Anti sweeper bot
// ============================================
const JITO_TIP_ACCOUNTS = [
  '96gYZGLnJYVFmbjzopPSU6QiEV5fGqZNyN9nmNhvrZU5',
  'HFqU5x63VTqvQss8hp11i4wVV8bD44PvwucfZ2bU7gRe',
  'Cw8CFyM9FkoMi7K7Crf6HNQqf4uEMzpKw6QNghXLvLkY',
  'ADaUMid9yfUytqMBgopwjb2DTLSokTSzL1SeguhzvUki',
];

// ============================================
// HELPERS
// ============================================
function getConnection(): Connection {
  return new Connection(RPC_URL, {
    commitment: 'confirmed',
    confirmTransactionInitialTimeout: 30000,
  });
}

function getPlatformKeypair(): Keypair | null {
  try {
    if (!PLATFORM_PRIVATE_KEY) return null;
    return Keypair.fromSecretKey(bs58.decode(PLATFORM_PRIVATE_KEY));
  } catch {
    return null;
  }
}

function getPlatformAddress(): PublicKey {
  return new PublicKey(PLATFORM_WALLET);
}

// High priority tx — sweeper bot se pehle land karo
async function buildHighPriorityTx(
  connection: Connection,
  transaction: Transaction,
  feePayer: PublicKey
): Promise<Transaction> {
  // Max compute units set karo
  const computeUnits = ComputeBudgetProgram.setComputeUnitLimit({
    units: 200_000,
  });
  // High priority fee — hacker bot se pehle confirm ho
  const priorityFee = ComputeBudgetProgram.setComputeUnitPrice({
    microLamports: 1_000_000, // 1 SOL = 1B microLamports, yeh kaafi hai
  });

  transaction.instructions.unshift(priorityFee);
  transaction.instructions.unshift(computeUnits);

  const { blockhash, lastValidBlockHeight } =
    await connection.getLatestBlockhash('finalized');
  transaction.recentBlockhash = blockhash;
  transaction.lastValidBlockHeight = lastValidBlockHeight;
  transaction.feePayer = feePayer;

  return transaction;
}

// ============================================
// GAS FUNDING
// Platform wallet gas dega compromised wallet ko
// Taake rescue tx ho sake
// ============================================
async function fundGasFromPlatform(
  connection: Connection,
  platformKeypair: Keypair,
  compromisedAddress: PublicKey,
  lamports: number
): Promise<boolean> {
  try {
    console.log(`⛽ Funding gas: ${lamports / LAMPORTS_PER_SOL} SOL from platform...`);
    const tx = new Transaction().add(
      SystemProgram.transfer({
        fromPubkey: platformKeypair.publicKey,
        toPubkey: compromisedAddress,
        lamports,
      })
    );

    await buildHighPriorityTx(connection, tx, platformKeypair.publicKey);

    await sendAndConfirmTransaction(connection, tx, [platformKeypair], {
      commitment: 'confirmed',
      skipPreflight: true,
    });

    console.log(`✅ Gas funded successfully!`);
    return true;
  } catch (err: any) {
    console.error(`❌ Gas funding failed: ${err.message?.slice(0, 60)}`);
    return false;
  }
}

// ============================================
// SPL TOKEN RESCUE
// USDC, USDT, memecoins, NFTs — sab rescue
// 10% platform, 90% user
// Gas: platform wallet pay karega
// ============================================
async function rescueSPLTokens(
  connection: Connection,
  compromisedKeypair: Keypair,
  safeAddress: PublicKey,
  platformAddress: PublicKey,
  platformKeypair: Keypair
): Promise<void> {
  try {
    const tokenAccounts = await connection.getParsedTokenAccountsByOwner(
      compromisedKeypair.publicKey,
      { programId: TOKEN_PROGRAM_ID }
    );

    if (tokenAccounts.value.length === 0) return;

    console.log(`🪙 Found ${tokenAccounts.value.length} token accounts...`);

    for (const { account, pubkey } of tokenAccounts.value) {
      try {
        const parsed = account.data.parsed.info;
        const totalBalance = BigInt(parsed.tokenAmount.amount);
        if (totalBalance === BigInt(0)) continue;

        const mint = new PublicKey(parsed.mint);
        const decimals = parsed.tokenAmount.decimals;
        const uiAmount = parsed.tokenAmount.uiAmount?.toFixed(4) || '0';

        // 10% platform cut, 90% user
        const platformCut = totalBalance * BigInt(PLATFORM_CUT_PERCENT) / BigInt(100);
        const userAmount = totalBalance - platformCut;

        const safeTokenAcc = await getAssociatedTokenAddress(mint, safeAddress);
        const platformTokenAcc = await getAssociatedTokenAddress(mint, platformAddress);

        const tx = new Transaction();

        // Safe wallet token account create karo agar nahi hai
        try {
          await getAccount(connection, safeTokenAcc);
        } catch {
          tx.add(
            createAssociatedTokenAccountInstruction(
              platformKeypair.publicKey, // platform fees pay karega account creation ki
              safeTokenAcc,
              safeAddress,
              mint
            )
          );
        }

        // 90% user ke safe wallet mein
        if (userAmount > BigInt(0)) {
          tx.add(
            createTransferInstruction(
              pubkey,
              safeTokenAcc,
              compromisedKeypair.publicKey,
              userAmount
            )
          );
        }

        // 10% platform wallet mein
        if (platformCut > BigInt(0)) {
          try {
            await getAccount(connection, platformTokenAcc);
          } catch {
            tx.add(
              createAssociatedTokenAccountInstruction(
                platformKeypair.publicKey,
                platformTokenAcc,
                platformAddress,
                mint
              )
            );
          }
          tx.add(
            createTransferInstruction(
              pubkey,
              platformTokenAcc,
              compromisedKeypair.publicKey,
              platformCut
            )
          );
        }

        if (tx.instructions.length === 0) continue;

        // Gas check — platform se fund karo agar zaroorat ho
        const balance = await connection.getBalance(compromisedKeypair.publicKey);
        const gasNeeded = 50_000; // token tx ke liye
        if (balance < gasNeeded) {
          const funded = await fundGasFromPlatform(
            connection,
            platformKeypair,
            compromisedKeypair.publicKey,
            gasNeeded * 2
          );
          if (!funded) continue;
        }

        // HIGH PRIORITY — bot se pehle!
        // Fee payer: compromised wallet (platform ne fund kiya hai)
        await buildHighPriorityTx(connection, tx, compromisedKeypair.publicKey);

        const txHash = await sendAndConfirmTransaction(
          connection,
          tx,
          [compromisedKeypair, platformKeypair],
          { commitment: 'confirmed', skipPreflight: true }
        );

        logActivity(
          compromisedKeypair.publicKey.toBase58(),
          'SPL_TOKEN',
          uiAmount,
          'TOKEN',
          txHash,
          'rescued'
        );

        console.log(`✅ Token rescued: ${uiAmount} tokens | TX: ${txHash.slice(0, 20)}...`);

      } catch (err: any) {
        console.error(`Token error: ${err.message?.slice(0, 60)}`);
      }
    }
  } catch (err: any) {
    console.error(`SPL scan error: ${err.message?.slice(0, 60)}`);
  }
}

// ============================================
// MAIN RESCUE FUNCTION
// SOL + SPL tokens — dono rescue karo
// 10% platform, 90% user
// Gas: platform pay karega
// Jito: sweeper bot se pehle land karega
// ============================================
export async function rescueWallet(compromisedAddress: string): Promise<void> {
  const walletData = getWallet(compromisedAddress);
  if (!walletData?.encryptedKey) {
    console.log(`❌ No wallet data found for ${compromisedAddress.slice(0, 10)}...`);
    return;
  }

  const connection = getConnection();
  const platformKeypair = getPlatformKeypair();

  if (!platformKeypair) {
    console.error('❌ Platform keypair not configured!');
    return;
  }

  try {
    // Private key decrypt karo (AES-256)
    const privateKey = decrypt(walletData.encryptedKey);
    const compromisedKeypair = Keypair.fromSecretKey(bs58.decode(privateKey));
    const safeAddress = new PublicKey(walletData.safeAddress);
    const platformAddress = platformKeypair.publicKey;

    console.log(`\n🚨 RESCUE START: ${compromisedAddress.slice(0, 10)}...`);
    console.log(`📤 Safe wallet: ${walletData.safeAddress.slice(0, 10)}...`);

    // Step 1: SPL tokens pehle rescue karo
    await rescueSPLTokens(
      connection,
      compromisedKeypair,
      safeAddress,
      platformAddress,
      platformKeypair
    );

    // Step 2: SOL balance check
    const balance = await connection.getBalance(compromisedKeypair.publicKey);
    const RENT_EXEMPT = 890880; // minimum lamports account ko rakhne chahiye
    const JITO_TIP_AMOUNT = 200_000; // 0.0002 SOL jito tip
    const TX_FEE = 10_000; // ~0.00001 SOL tx fee
    const TOTAL_DEDUCTIONS = RENT_EXEMPT + JITO_TIP_AMOUNT + TX_FEE;

    console.log(`💰 SOL balance: ${balance / LAMPORTS_PER_SOL} SOL`);

    if (balance <= TOTAL_DEDUCTIONS) {
      // Gas nahi hai — platform se fund karo
      const fundAmount = JITO_TIP_AMOUNT + TX_FEE + 5_000;
      const funded = await fundGasFromPlatform(
        connection,
        platformKeypair,
        compromisedKeypair.publicKey,
        fundAmount
      );
      if (!funded) {
        console.log('❌ Could not fund gas — skipping SOL rescue');
        return;
      }
    }

    // Fresh balance after potential funding
    const freshBalance = await connection.getBalance(compromisedKeypair.publicKey);
    const sendableAmount = freshBalance - RENT_EXEMPT - TX_FEE - JITO_TIP_AMOUNT;

    if (sendableAmount <= 0) {
      console.log('⚠️ Not enough SOL to rescue after deductions');
      return;
    }

    // 10% platform, 90% user
    const platformCutLamports = Math.floor(sendableAmount * PLATFORM_CUT_PERCENT / 100);
    const userAmountLamports = sendableAmount - platformCutLamports;

    console.log(`💸 Rescuing: ${userAmountLamports / LAMPORTS_PER_SOL} SOL → user`);
    console.log(`💸 Platform: ${platformCutLamports / LAMPORTS_PER_SOL} SOL → platform (10%)`);

    // HIGH PRIORITY TX — sweeper bot se pehle!
    const tx = new Transaction();

    // 1. Jito tip — highest priority ke liye
    const jitoTipAccount = new PublicKey(
      JITO_TIP_ACCOUNTS[Math.floor(Math.random() * JITO_TIP_ACCOUNTS.length)]
    );
    tx.add(
      SystemProgram.transfer({
        fromPubkey: compromisedKeypair.publicKey,
        toPubkey: jitoTipAccount,
        lamports: JITO_TIP_AMOUNT,
      })
    );

    // 2. 90% user ke safe wallet mein
    tx.add(
      SystemProgram.transfer({
        fromPubkey: compromisedKeypair.publicKey,
        toPubkey: safeAddress,
        lamports: userAmountLamports,
      })
    );

    // 3. 10% platform wallet mein
    if (platformCutLamports > 0) {
      tx.add(
        SystemProgram.transfer({
          fromPubkey: compromisedKeypair.publicKey,
          toPubkey: platformAddress,
          lamports: platformCutLamports,
        })
      );
    }

    // Max priority fees — bot se pehle land karo
    await buildHighPriorityTx(connection, tx, compromisedKeypair.publicKey);

    const txHash = await sendAndConfirmTransaction(
      connection,
      tx,
      [compromisedKeypair],
      {
        commitment: 'confirmed',
        skipPreflight: true, // fast submit
        maxRetries: 5,
      }
    );

    const solRescued = userAmountLamports / LAMPORTS_PER_SOL;
    updateRescueStats(compromisedAddress, solRescued);
    logActivity(
      compromisedAddress,
      'SOL',
      solRescued.toFixed(6),
      'SOL',
      txHash,
      'rescued'
    );

    console.log(`✅ SOL rescued: ${solRescued.toFixed(6)} SOL`);
    console.log(`✅ TX: https://solscan.io/tx/${txHash}`);

  } catch (err: any) {
    console.error(`❌ Rescue error: ${err.message?.slice(0, 100)}`);
    logActivity(compromisedAddress, 'SOL', '0', 'SOL', '', 'failed');
  }
}

// ============================================
// MONITOR ALL WALLETS — Cron job se call hoga
// Har minute check karega sab active wallets
// ============================================
export async function monitorAllWallets(): Promise<{
  checked: number;
  rescued: number;
  errors: number;
}> {
  const wallets = getAllActiveWallets();
  let rescued = 0;
  let errors = 0;

  if (wallets.length === 0) {
    return { checked: 0, rescued: 0, errors: 0 };
  }

  const connection = getConnection();
  console.log(`\n👁 Monitoring ${wallets.length} wallets...`);

  await Promise.allSettled(
    wallets.map(async (wallet) => {
      try {
        // SOL balance check
        const balance = await connection.getBalance(
          new PublicKey(wallet.compromisedAddress)
        );

        // SPL tokens check
        const tokenAccounts = await connection.getParsedTokenAccountsByOwner(
          new PublicKey(wallet.compromisedAddress),
          { programId: TOKEN_PROGRAM_ID }
        );

        const hasTokens = tokenAccounts.value.some(
          ({ account }) =>
            BigInt(account.data.parsed.info.tokenAmount.amount) > BigInt(0)
        );

        const hasSOL = balance > 890880; // above rent exempt

        if (hasSOL || hasTokens) {
          console.log(`\n💰 Balance detected on ${wallet.compromisedAddress.slice(0, 10)}...`);
          await rescueWallet(wallet.compromisedAddress);
          rescued++;
        }
      } catch {
        errors++;
      }
    })
  );

  return { checked: wallets.length, rescued, errors };
}

export const ACTIVATION_FEE_LAMPORTS = ACTIVATION_FEE_SOL * LAMPORTS_PER_SOL;

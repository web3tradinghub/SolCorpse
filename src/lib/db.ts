import fs from 'fs';
import crypto from 'crypto';

const DB_PATH = '/tmp/solcorpse-db.json';
const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY || 'solcorpse_32byte_secret_key_here!';

interface WalletRecord {
  compromisedAddress: string;
  safeAddress: string;
  encryptedKey: string;
  activatedAt: number;
  rescuedSOL: number;
  rescueCount: number;
  lastRescueAt: number;
  isActive: boolean;
}

interface ActivityRecord {
  id: string;
  compromisedAddress: string;
  type: string;
  amount: string;
  symbol: string;
  txHash: string;
  status: 'rescued' | 'failed';
  timestamp: number;
}

interface DB {
  wallets: Record<string, WalletRecord>;
  activity: ActivityRecord[];
}

function readDB(): DB {
  try {
    if (fs.existsSync(DB_PATH)) {
      return JSON.parse(fs.readFileSync(DB_PATH, 'utf-8'));
    }
  } catch {}
  return { wallets: {}, activity: [] };
}

function writeDB(db: DB) {
  try {
    fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
  } catch (err) {
    console.error('DB write error:', err);
  }
}

export function encrypt(text: string): string {
  const key = crypto.scryptSync(ENCRYPTION_KEY, 'salt', 32);
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv('aes-256-cbc', key, iv);
  let enc = cipher.update(text);
  enc = Buffer.concat([enc, cipher.final()]);
  return iv.toString('hex') + ':' + enc.toString('hex');
}

export function decrypt(text: string): string {
  const key = crypto.scryptSync(ENCRYPTION_KEY, 'salt', 32);
  const [ivHex, encHex] = text.split(':');
  const decipher = crypto.createDecipheriv('aes-256-cbc', key, Buffer.from(ivHex, 'hex'));
  let dec = decipher.update(Buffer.from(encHex, 'hex'));
  dec = Buffer.concat([dec, decipher.final()]);
  return dec.toString();
}

export function saveWallet(compromisedAddress: string, safeAddress: string, privateKey: string) {
  const db = readDB();
  db.wallets[compromisedAddress.toLowerCase()] = {
    compromisedAddress: compromisedAddress.toLowerCase(),
    safeAddress,
    encryptedKey: encrypt(privateKey),
    activatedAt: Date.now(),
    rescuedSOL: 0,
    rescueCount: 0,
    lastRescueAt: 0,
    isActive: true,
  };
  writeDB(db);
}

export function getWallet(compromisedAddress: string): WalletRecord | null {
  const db = readDB();
  return db.wallets[compromisedAddress.toLowerCase()] || null;
}

export function getAllActiveWallets(): WalletRecord[] {
  const db = readDB();
  return Object.values(db.wallets).filter(w => w.isActive);
}

export function updateRescueStats(compromisedAddress: string, solAmount: number) {
  const db = readDB();
  const wallet = db.wallets[compromisedAddress.toLowerCase()];
  if (wallet) {
    wallet.rescuedSOL += solAmount;
    wallet.rescueCount += 1;
    wallet.lastRescueAt = Date.now();
  }
  writeDB(db);
}

export function logActivity(
  compromisedAddress: string,
  type: string,
  amount: string,
  symbol: string,
  txHash: string,
  status: 'rescued' | 'failed'
) {
  const db = readDB();
  db.activity.unshift({
    id: crypto.randomUUID(),
    compromisedAddress: compromisedAddress.toLowerCase(),
    type,
    amount,
    symbol,
    txHash,
    status,
    timestamp: Date.now(),
  });
  db.activity = db.activity.slice(0, 500);
  writeDB(db);
}

export function getActivityLog(compromisedAddress: string): ActivityRecord[] {
  const db = readDB();
  return db.activity.filter(
    a => a.compromisedAddress === compromisedAddress.toLowerCase()
  );
}

export function getPlatformStats() {
  const db = readDB();
  const wallets = Object.values(db.wallets);
  return {
    totalActivations: wallets.length,
    totalRescuedSOL: wallets.reduce((sum, w) => sum + w.rescuedSOL, 0),
    activeWallets: wallets.filter(w => w.isActive).length,
  };
}

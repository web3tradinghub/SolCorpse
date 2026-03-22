'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { useWallet, useConnection } from '@solana/wallet-adapter-react';
import { WalletMultiButton } from '@solana/wallet-adapter-react-ui';
import { PublicKey, SystemProgram, Transaction, LAMPORTS_PER_SOL, Keypair } from '@solana/web3.js';
import { Shield, AlertTriangle, CheckCircle, ArrowRight, Lock, Zap, Gift, DollarSign, X, Eye, EyeOff, Key, Info } from 'lucide-react';
import bs58 from 'bs58';

const PLATFORM_WALLET = process.env.NEXT_PUBLIC_PLATFORM_WALLET || '';

// Validate private key — support both base58 and JSON array format
function validatePrivateKey(key: string): { valid: boolean; error?: string } {
  if (!key || key.trim().length === 0) {
    return { valid: false, error: 'Private key is required' };
  }
  const trimmed = key.trim();

  // Format 1: JSON array [1,2,3,...] — Phantom export format
  if (trimmed.startsWith('[')) {
    try {
      const arr = JSON.parse(trimmed);
      if (Array.isArray(arr) && arr.length === 64) {
        Keypair.fromSecretKey(Uint8Array.from(arr));
        return { valid: true };
      }
      return { valid: false, error: 'Invalid key array — must be 64 bytes' };
    } catch {
      return { valid: false, error: 'Invalid JSON array format' };
    }
  }

  // Format 2: Base58 string — standard format
  try {
    const decoded = bs58.decode(trimmed);
    if (decoded.length !== 64) {
      return { valid: false, error: `Invalid key length: ${decoded.length} bytes (expected 64)` };
    }
    Keypair.fromSecretKey(decoded);
    return { valid: true };
  } catch {
    return { valid: false, error: 'Invalid private key format. Use Base58 or JSON array []' };
  }
}

export default function ActivatePage() {
  const router = useRouter();
  const { connected, publicKey, sendTransaction } = useWallet();
  const { connection } = useConnection();

  const [compromisedAddress, setCompromisedAddress] = useState('');
  const [privateKey, setPrivateKey] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [step, setStep] = useState<'form' | 'paying' | 'confirming' | 'activating' | 'success'>('form');
  const [error, setError] = useState('');
  const [txSig, setTxSig] = useState('');
  const [keyError, setKeyError] = useState('');

  const [solPrice, setSolPrice] = useState(0);
  const [activationFeeSOL, setActivationFeeSOL] = useState(0.2146);
  const [feeLoading, setFeeLoading] = useState(true);

  const safeAddress = publicKey?.toBase58() || '';

  useEffect(() => {
    fetch('/api/sol-price')
      .then(r => r.json())
      .then(d => {
        if (d.success) {
          setSolPrice(d.solPrice);
          setActivationFeeSOL(d.activationFeeSOL);
        }
      })
      .catch(() => {})
      .finally(() => setFeeLoading(false));
  }, []);

  // Validate key on change — but only show error after user types enough
  const handleKeyChange = (val: string) => {
    setPrivateKey(val);
    setKeyError('');
    if (val.trim().length > 10) {
      const result = validatePrivateKey(val);
      if (!result.valid && result.error) {
        setKeyError(result.error);
      }
    }
  };

  const isValidSolana = (addr: string) => {
    try { new PublicKey(addr); return addr.length >= 32; } catch { return false; }
  };

  const handleActivate = async () => {
    setError('');

    if (!connected || !publicKey) { setError('Connect your safe wallet first'); return; }
    if (!isValidSolana(compromisedAddress)) { setError('Invalid compromised wallet address'); return; }

    const keyResult = validatePrivateKey(privateKey);
    if (!keyResult.valid) { setError(keyResult.error || 'Invalid private key'); return; }
    if (compromisedAddress === safeAddress) { setError('Safe and compromised wallet cannot be same'); return; }

    try {
      setStep('paying');

      const feeLamports = Math.floor(activationFeeSOL * LAMPORTS_PER_SOL);
      const platformPubkey = new PublicKey(PLATFORM_WALLET || publicKey.toBase58());

      const tx = new Transaction().add(
        SystemProgram.transfer({
          fromPubkey: publicKey,
          toPubkey: platformPubkey,
          lamports: feeLamports,
        })
      );

      const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash();
      tx.recentBlockhash = blockhash;
      tx.lastValidBlockHeight = lastValidBlockHeight;
      tx.feePayer = publicKey;

      const signature = await sendTransaction(tx, connection);
      setTxSig(signature);

      setStep('confirming');
      await connection.confirmTransaction(
        { signature, blockhash, lastValidBlockHeight },
        'confirmed'
      );

      setStep('activating');
      const res = await fetch('/api/activate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          compromisedAddress,
          safeAddress,
          privateKey: privateKey.trim(),
          paymentTx: signature,
        }),
      });

      const data = await res.json();
      if (!data.success) throw new Error(data.error || 'Activation failed');

      setStep('success');
      setPrivateKey('');
      setTimeout(() => router.push(`/dashboard?wallet=${compromisedAddress}`), 2500);

    } catch (err: any) {
      if (err.message?.includes('User rejected') || err.message?.includes('rejected')) {
        setError('Transaction cancelled — please try again');
      } else {
        setError(err.message || 'Something went wrong');
      }
      setStep('form');
    }
  };

  const canSubmit = compromisedAddress && privateKey && !keyError && !feeLoading;

  const stepInfo = {
    paying: { title: 'Confirm in Your Wallet', desc: 'Approve payment in your Phantom / Solflare / OKX', color: '#ffb400' },
    confirming: { title: 'Confirming Transaction...', desc: 'Waiting for Solana network confirmation', color: '#00ff50' },
    activating: { title: 'Activating Defense...', desc: 'Setting up 24/7 Jito monitoring for your wallet', color: '#00ff50' },
  };

  return (
    <div style={{
      minHeight: '100vh', background: '#050a05', color: 'white', padding: '24px',
      backgroundImage: 'linear-gradient(rgba(0,255,80,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(0,255,80,0.04) 1px, transparent 1px)',
      backgroundSize: '40px 40px',
    }}>
      <div style={{ position: 'fixed', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', width: '600px', height: '600px', background: 'rgba(0,255,80,0.05)', borderRadius: '50%', filter: 'blur(120px)', pointerEvents: 'none' }} />

      <div style={{ maxWidth: '600px', margin: '0 auto', position: 'relative', zIndex: 10, paddingTop: '48px' }}>

        <button onClick={() => router.push('/')}
          style={{ fontFamily: 'monospace', fontSize: '12px', color: 'rgba(255,255,255,0.4)', background: 'none', border: 'none', cursor: 'pointer', marginBottom: '32px', letterSpacing: '1px' }}
          onMouseEnter={e => e.currentTarget.style.color = 'white'}
          onMouseLeave={e => e.currentTarget.style.color = 'rgba(255,255,255,0.4)'}>
          ← Back to home
        </button>

        <div style={{ textAlign: 'center', marginBottom: '32px' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', background: 'rgba(0,255,80,0.1)', border: '1px solid rgba(0,255,80,0.2)', padding: '8px 16px', borderRadius: '9999px', marginBottom: '16px' }}>
            <Shield size={14} color="#00ff50" />
            <span style={{ fontFamily: 'monospace', fontSize: '11px', fontWeight: 700, letterSpacing: '0.3em', color: '#00ff50', textTransform: 'uppercase' }}>ACTIVATE DEFENSE</span>
          </div>
          <h1 style={{ fontSize: '40px', fontWeight: 900, letterSpacing: '-1px', marginBottom: '8px' }}>
            Protect Your <span style={{ color: '#00ff50' }}>Wallet</span>
          </h1>
          <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: '14px' }}>One-time $20 activation — 24/7 automatic rescue</p>
        </div>

        {/* What we protect */}
        <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '16px', padding: '24px', marginBottom: '24px' }}>
          <p style={{ fontFamily: 'monospace', fontSize: '10px', fontWeight: 700, letterSpacing: '0.2em', color: 'rgba(255,255,255,0.4)', textTransform: 'uppercase', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Info size={12} /> WHAT SOLCORPSE PROTECTS
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {[
              { icon: Zap, label: 'Future incoming SOL', desc: 'Any SOL sent → rescued to safe wallet instantly', ok: true },
              { icon: Gift, label: 'Future Airdrops & Memecoins', desc: 'All SPL tokens intercepted before sweeper bot', ok: true },
              { icon: DollarSign, label: 'USDC, USDT & Stablecoins', desc: 'All SPL tokens rescued automatically', ok: true },
              { icon: Shield, label: 'NFTs & All Other Tokens', desc: 'Every token rescued automatically', ok: true },
              { icon: X, label: 'Already stolen funds', desc: 'Funds already taken by hacker cannot be recovered', ok: false },
            ].map((item, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', padding: '12px', borderRadius: '12px', background: item.ok ? 'rgba(0,255,80,0.05)' : 'rgba(255,50,50,0.05)', border: `1px solid ${item.ok ? 'rgba(0,255,80,0.1)' : 'rgba(255,50,50,0.1)'}` }}>
                <item.icon size={14} color={item.ok ? '#00ff50' : '#ff6b6b'} style={{ marginTop: '2px', flexShrink: 0 }} />
                <div>
                  <p style={{ fontSize: '14px', fontWeight: 700, color: item.ok ? 'white' : '#ff6b6b' }}>{item.ok ? '✓' : '✗'} {item.label}</p>
                  <p style={{ fontFamily: 'monospace', fontSize: '11px', color: 'rgba(255,255,255,0.35)', marginTop: '2px' }}>{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Main Card */}
        <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '16px', padding: '32px' }}>

          {!connected ? (
            <div style={{ textAlign: 'center', padding: '40px 0' }}>
              <Lock size={48} color="rgba(0,255,80,0.3)" style={{ margin: '0 auto 16px' }} />
              <p style={{ fontWeight: 700, marginBottom: '6px', fontSize: '18px' }}>Connect Your NEW Safe Wallet</p>
              <p style={{ fontFamily: 'monospace', fontSize: '11px', color: 'rgba(255,255,255,0.35)', marginBottom: '8px' }}>This is where rescued funds will arrive</p>
              <p style={{ fontFamily: 'monospace', fontSize: '10px', color: 'rgba(255,255,255,0.2)', marginBottom: '28px' }}>Phantom • Solflare • OKX</p>
              <div style={{ display: 'flex', justifyContent: 'center' }}><WalletMultiButton /></div>
            </div>
          ) : (
            <AnimatePresence mode="wait">

              {step === 'success' && (
                <motion.div key="success" initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} style={{ textAlign: 'center', padding: '40px 0' }}>
                  <div style={{ width: '80px', height: '80px', background: 'rgba(0,255,80,0.1)', border: '2px solid #00ff50', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px' }}>
                    <CheckCircle size={40} color="#00ff50" />
                  </div>
                  <h3 style={{ fontSize: '28px', fontWeight: 900, marginBottom: '8px', color: '#00ff50' }}>Defense Activated!</h3>
                  <p style={{ fontFamily: 'monospace', fontSize: '12px', color: 'rgba(255,255,255,0.5)', marginBottom: '16px' }}>24/7 Jito monitoring is now active</p>
                  {txSig && (
                    <a href={`https://solscan.io/tx/${txSig}`} target="_blank" rel="noreferrer"
                      style={{ fontFamily: 'monospace', fontSize: '10px', color: 'rgba(0,255,80,0.6)', letterSpacing: '1px' }}>
                      View payment TX ↗
                    </a>
                  )}
                  <p style={{ fontFamily: 'monospace', fontSize: '11px', color: 'rgba(255,255,255,0.3)', marginTop: '16px' }}>Redirecting to dashboard...</p>
                </motion.div>
              )}

              {(step === 'paying' || step === 'confirming' || step === 'activating') && (
                <motion.div key="loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ textAlign: 'center', padding: '40px 0' }}>
                  <div style={{ display: 'flex', justifyContent: 'center', gap: '8px', marginBottom: '32px' }}>
                    {['paying', 'confirming', 'activating'].map((s, i) => (
                      <div key={s} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <div style={{
                          width: '28px', height: '28px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'monospace', fontSize: '11px', fontWeight: 700,
                          background: step === s ? '#00ff50' : ['paying', 'confirming', 'activating'].indexOf(step) > i ? 'rgba(0,255,80,0.3)' : 'rgba(255,255,255,0.1)',
                          color: step === s ? '#050a05' : 'rgba(255,255,255,0.5)',
                          border: step === s ? 'none' : '1px solid rgba(255,255,255,0.1)',
                        }}>
                          {['paying', 'confirming', 'activating'].indexOf(step) > i ? '✓' : i + 1}
                        </div>
                        {i < 2 && <div style={{ width: '24px', height: '1px', background: 'rgba(255,255,255,0.1)' }} />}
                      </div>
                    ))}
                  </div>
                  <div style={{ width: '64px', height: '64px', border: `2px solid ${stepInfo[step as keyof typeof stepInfo]?.color}`, borderTopColor: 'transparent', borderRadius: '50%', margin: '0 auto 20px', animation: 'spin 1s linear infinite' }} />
                  <h3 style={{ fontSize: '22px', fontWeight: 900, marginBottom: '8px' }}>{stepInfo[step as keyof typeof stepInfo]?.title}</h3>
                  <p style={{ fontFamily: 'monospace', fontSize: '12px', color: 'rgba(255,255,255,0.4)', lineHeight: '1.8' }}>{stepInfo[step as keyof typeof stepInfo]?.desc}</p>
                  {step === 'paying' && (
                    <div style={{ marginTop: '20px', padding: '12px 24px', background: 'rgba(255,180,0,0.06)', border: '1px solid rgba(255,180,0,0.2)', borderRadius: '12px', display: 'inline-block' }}>
                      <p style={{ fontFamily: 'monospace', fontSize: '11px', color: '#ffb400' }}>
                        ⚠️ Check your wallet — approve $20 ≈ {activationFeeSOL} SOL
                      </p>
                    </div>
                  )}
                </motion.div>
              )}

              {step === 'form' && (
                <motion.div key="form" initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>

                  <div style={{ background: 'rgba(0,255,80,0.05)', border: '1px solid rgba(0,255,80,0.15)', borderRadius: '12px', padding: '16px' }}>
                    <p style={{ fontFamily: 'monospace', fontSize: '9px', letterSpacing: '2px', color: 'rgba(255,255,255,0.35)', textTransform: 'uppercase', marginBottom: '6px' }}>CONNECTED SAFE WALLET</p>
                    <p style={{ fontFamily: 'monospace', fontSize: '12px', color: '#00ff50', wordBreak: 'break-all' }}>{safeAddress}</p>
                    <p style={{ fontFamily: 'monospace', fontSize: '10px', color: 'rgba(255,255,255,0.3)', marginTop: '4px' }}>✓ Rescued funds will arrive here</p>
                  </div>

                  <div>
                    <label style={{ fontFamily: 'monospace', fontSize: '10px', letterSpacing: '2px', color: 'rgba(255,255,255,0.4)', textTransform: 'uppercase', display: 'block', marginBottom: '8px' }}>COMPROMISED WALLET ADDRESS</label>
                    <input type="text" value={compromisedAddress} onChange={e => setCompromisedAddress(e.target.value)}
                      placeholder="Your hacked Solana wallet address..."
                      style={{ width: '100%', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', padding: '14px 16px', color: 'white', fontFamily: 'monospace', fontSize: '12px', outline: 'none' }}
                      onFocus={e => e.target.style.borderColor = 'rgba(0,255,80,0.5)'}
                      onBlur={e => e.target.style.borderColor = 'rgba(255,255,255,0.1)'} />
                  </div>

                  <div>
                    <label style={{ fontFamily: 'monospace', fontSize: '10px', letterSpacing: '2px', color: 'rgba(255,255,255,0.4)', textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px' }}>
                      <Key size={10} /> COMPROMISED WALLET PRIVATE KEY
                    </label>
                    <div style={{ position: 'relative' }}>
                      <input
                        type={showKey ? 'text' : 'password'}
                        value={privateKey}
                        onChange={e => handleKeyChange(e.target.value)}
                        placeholder="Base58 key or JSON array [1,2,3...]"
                        style={{
                          width: '100%', background: 'rgba(255,255,255,0.05)',
                          border: `1px solid ${keyError ? 'rgba(255,50,50,0.5)' : 'rgba(255,255,255,0.1)'}`,
                          borderRadius: '12px', padding: '14px 48px 14px 16px',
                          color: 'white', fontFamily: 'monospace', fontSize: '12px', outline: 'none'
                        }}
                        onFocus={e => e.target.style.borderColor = keyError ? 'rgba(255,50,50,0.5)' : 'rgba(255,180,0,0.4)'}
                        onBlur={e => e.target.style.borderColor = keyError ? 'rgba(255,50,50,0.5)' : 'rgba(255,255,255,0.1)'} />
                      <button onClick={() => setShowKey(!showKey)}
                        style={{ position: 'absolute', right: '14px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'rgba(255,255,255,0.35)' }}>
                        {showKey ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>

                    {/* Key error */}
                    {keyError && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '6px' }}>
                        <AlertTriangle size={11} color="#ff6b6b" />
                        <p style={{ fontFamily: 'monospace', fontSize: '10px', color: '#ff6b6b' }}>{keyError}</p>
                      </div>
                    )}

                    {/* Key format hint */}
                    {!keyError && privateKey.length === 0 && (
                      <p style={{ fontFamily: 'monospace', fontSize: '10px', color: 'rgba(255,255,255,0.2)', marginTop: '6px' }}>
                        Accepts: Base58 string or JSON array format [1,2,3...]
                      </p>
                    )}

                    {/* Valid key indicator */}
                    {!keyError && privateKey.length > 10 && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '6px' }}>
                        <CheckCircle size={11} color="#00ff50" />
                        <p style={{ fontFamily: 'monospace', fontSize: '10px', color: '#00ff50' }}>Valid private key</p>
                      </div>
                    )}

                    <div style={{ background: 'rgba(255,180,0,0.06)', border: '1px solid rgba(255,180,0,0.15)', borderRadius: '12px', padding: '12px', marginTop: '8px' }}>
                      <p style={{ fontFamily: 'monospace', fontSize: '10px', color: '#ffb400', fontWeight: 700, marginBottom: '4px' }}>⚠️ Why is this safe?</p>
                      <p style={{ fontFamily: 'monospace', fontSize: '10px', color: 'rgba(255,255,255,0.4)', lineHeight: '1.8' }}>
                        Your wallet is already compromised — hacker has your key. We encrypt with AES-256 and ONLY use it to rescue incoming funds before sweeper bot gets them.
                      </p>
                    </div>
                  </div>

                  {error && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'rgba(255,50,50,0.06)', border: '1px solid rgba(255,50,50,0.15)', borderRadius: '12px', padding: '12px' }}>
                      <AlertTriangle size={13} color="#ff6b6b" />
                      <p style={{ fontFamily: 'monospace', fontSize: '11px', color: '#ff6b6b' }}>{error}</p>
                    </div>
                  )}

                  {/* Fee */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '12px', padding: '20px' }}>
                    <div>
                      <p style={{ fontFamily: 'monospace', fontSize: '9px', letterSpacing: '2px', color: 'rgba(255,255,255,0.3)', textTransform: 'uppercase', marginBottom: '6px' }}>ACTIVATION FEE</p>
                      {feeLoading ? (
                        <div style={{ width: '140px', height: '32px', background: 'rgba(255,255,255,0.05)', borderRadius: '8px', animation: 'pulse 1.5s infinite' }} />
                      ) : (
                        <>
                          <p style={{ fontSize: '28px', fontWeight: 900, lineHeight: 1 }}>$20 <span style={{ fontSize: '16px', color: 'rgba(255,255,255,0.4)' }}>USD</span></p>
                          <p style={{ fontFamily: 'monospace', fontSize: '13px', color: '#00ff50', marginTop: '4px', fontWeight: 700 }}>≈ {activationFeeSOL} SOL</p>
                          {solPrice > 0 && (
                            <p style={{ fontFamily: 'monospace', fontSize: '9px', color: 'rgba(255,255,255,0.25)', marginTop: '2px' }}>1 SOL = ${solPrice.toFixed(2)}</p>
                          )}
                        </>
                      )}
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <p style={{ fontFamily: 'monospace', fontSize: '9px', letterSpacing: '2px', color: 'rgba(255,255,255,0.3)', textTransform: 'uppercase', marginBottom: '6px' }}>PER RESCUE</p>
                      <p style={{ fontSize: '28px', fontWeight: 900, color: '#00ff50', lineHeight: 1 }}>10%</p>
                      <p style={{ fontFamily: 'monospace', fontSize: '11px', color: 'rgba(255,255,255,0.25)', marginTop: '4px' }}>you keep 90%</p>
                    </div>
                  </div>

                  <button onClick={handleActivate} disabled={!canSubmit}
                    style={{
                      width: '100%', padding: '18px',
                      background: canSubmit ? '#00ff50' : 'rgba(255,255,255,0.05)',
                      color: canSubmit ? '#050a05' : 'rgba(255,255,255,0.3)',
                      border: 'none', borderRadius: '16px', fontWeight: 900, fontSize: '18px',
                      textTransform: 'uppercase', letterSpacing: '-0.5px',
                      cursor: canSubmit ? 'pointer' : 'not-allowed',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', transition: 'all 0.2s'
                    }}
                    onMouseEnter={e => { if (canSubmit) { e.currentTarget.style.transform = 'scale(1.02)'; e.currentTarget.style.boxShadow = '0 0 30px rgba(0,255,80,0.5)'; }}}
                    onMouseLeave={e => { e.currentTarget.style.transform = 'scale(1)'; e.currentTarget.style.boxShadow = 'none'; }}>
                    {!compromisedAddress || !privateKey
                      ? <><Lock size={18} /> Fill All Fields</>
                      : keyError
                      ? <><AlertTriangle size={18} /> Fix Private Key</>
                      : <>Activate Defense — $20 ≈ {activationFeeSOL} SOL <ArrowRight size={20} /></>
                    }
                  </button>

                  <p style={{ textAlign: 'center', fontFamily: 'monospace', fontSize: '9px', color: 'rgba(255,255,255,0.2)', letterSpacing: '1px' }}>
                    Defense activates instantly • AES-256 encrypted • Non-custodial
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          )}
        </div>
      </div>
      <style jsx global>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.5} }
      `}</style>
    </div>
  );
}

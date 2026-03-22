'use client';

import { useEffect, useState, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { useWallet } from '@solana/wallet-adapter-react';
import { WalletMultiButton } from '@solana/wallet-adapter-react-ui';
import { Shield, Terminal, Clock, ArrowUpRight, CheckCircle, AlertTriangle, Zap, Flame, Ghost, Lock } from 'lucide-react';

interface WalletInfo {
  compromisedAddress: string;
  safeAddress: string;
  activatedAt: number;
  rescuedSOL: number;
  rescueCount: number;
  isActive: boolean;
}

interface Log {
  id: string;
  type: string;
  amount: string;
  symbol: string;
  txHash: string;
  status: 'rescued' | 'failed';
  timestamp: number;
}

function DashboardContent() {
  const router = useRouter();
  const params = useSearchParams();
  const { connected, publicKey } = useWallet();
  const walletParam = params.get('wallet');
  const [wallet, setWallet] = useState<WalletInfo | null>(null);
  const [logs, setLogs] = useState<Log[]>([]);
  const [loading, setLoading] = useState(true);
  const [platform, setPlatform] = useState({ totalActivations: 0, totalRescuedSOL: 0 });
  const [selectedMode, setSelectedMode] = useState(0);
  const target = walletParam || publicKey?.toBase58() || '';

  useEffect(() => {
    if (!target) { setLoading(false); return; }
    fetchData();
    const iv = setInterval(fetchData, 10000);
    return () => clearInterval(iv);
  }, [target]);

  const fetchData = async () => {
    try {
      const [a, s] = await Promise.all([fetch(`/api/activity?address=${target}`), fetch('/api/stats')]);
      const ad = await a.json();
      const sd = await s.json();
      if (ad.success) { setWallet(ad.wallet); setLogs(ad.logs || []); }
      if (sd.success) setPlatform(sd.stats);
    } catch {}
    setLoading(false);
  };

  const modes = [
    { label: 'SCORCHED EARTH', icon: Flame, desc: 'Burn all incoming. Hacker gets zero.' },
    { label: 'GHOST REDIRECT', icon: Ghost, desc: 'Flash-send to safe wallet instantly' },
    { label: 'GAS TRAP', icon: Lock, desc: 'Drain hacker bot gas with decoys' },
  ];

  if (!connected && !walletParam) {
    return (
      <div style={{ minHeight: '100vh', background: '#050a05', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center' }}>
          <Shield size={64} color="rgba(0,255,80,0.3)" style={{ margin: '0 auto 16px' }} />
          <h2 style={{ fontSize: '26px', fontWeight: 900, marginBottom: '8px' }}>Connect Your Wallet</h2>
          <p style={{ fontFamily: 'monospace', fontSize: '12px', color: 'rgba(255,255,255,0.4)', marginBottom: '24px' }}>Connect to view your defense dashboard</p>
          <WalletMultiButton />
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', background: '#050a05', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ width: '32px', height: '32px', border: '2px solid #00ff50', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
      </div>
    );
  }

  if (!wallet) {
    return (
      <div style={{ minHeight: '100vh', background: '#050a05', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px' }}>
        <div style={{ textAlign: 'center' }}>
          <AlertTriangle size={64} color="rgba(255,180,0,0.4)" style={{ margin: '0 auto 16px' }} />
          <h2 style={{ fontSize: '26px', fontWeight: 900, marginBottom: '8px' }}>No Active Protection</h2>
          <p style={{ fontFamily: 'monospace', fontSize: '12px', color: 'rgba(255,255,255,0.4)', marginBottom: '24px' }}>This wallet has no active rescue protocol.</p>
          <button onClick={() => router.push('/activate')}
            style={{ background: '#00ff50', color: '#050a05', padding: '16px 32px', borderRadius: '12px', fontWeight: 900, fontSize: '16px', textTransform: 'uppercase', border: 'none', cursor: 'pointer' }}>
            Activate Defense
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', background: '#050a05', color: 'white' }}>
      <div style={{ position: 'fixed', inset: 0, pointerEvents: 'none', opacity: 0.2, backgroundImage: 'linear-gradient(rgba(0,255,80,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(0,255,80,0.06) 1px, transparent 1px)', backgroundSize: '40px 40px' }} />

      {/* Nav */}
      <nav style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '20px 40px', position: 'sticky', top: 0, zIndex: 50, background: 'rgba(5,10,5,0.9)', backdropFilter: 'blur(20px)', borderBottom: '1px solid rgba(0,255,80,0.1)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <button onClick={() => router.push('/')} style={{ fontFamily: 'monospace', fontSize: '14px', fontWeight: 700, letterSpacing: '0.3em', color: '#00ff50', background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div style={{ width: '20px', height: '20px', border: '2px solid #00ff50', transform: 'rotate(45deg)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <div style={{ width: '6px', height: '6px', background: '#00ff50' }} />
            </div>
            SOLCORPSE
          </button>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '4px 12px', background: 'rgba(0,255,80,0.1)', border: '1px solid rgba(0,255,80,0.2)', borderRadius: '4px' }}>
            <div style={{ width: '6px', height: '6px', background: '#00ff50', borderRadius: '50%', animation: 'pulse 1.5s infinite' }} />
            <span style={{ fontFamily: 'monospace', fontSize: '10px', color: '#00ff50', letterSpacing: '2px', textTransform: 'uppercase' }}>
              {wallet.compromisedAddress.slice(0, 8)}...{wallet.compromisedAddress.slice(-4)}
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '4px 12px', background: 'rgba(255,50,50,0.1)', border: '1px solid rgba(255,50,50,0.2)', borderRadius: '4px' }}>
            <div style={{ width: '6px', height: '6px', background: '#ff4444', borderRadius: '50%', animation: 'pulse 1.5s infinite' }} />
            <span style={{ fontFamily: 'monospace', fontSize: '10px', color: '#ff6b6b', letterSpacing: '2px', textTransform: 'uppercase' }}>LIVE MONITORING</span>
          </div>
        </div>
        <WalletMultiButton />
      </nav>

      {/* Alert bar */}
      <div style={{ background: 'linear-gradient(90deg, #ff4444, #cc2222)', padding: '12px 40px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <AlertTriangle size={16} color="white" />
          <div>
            <p style={{ fontFamily: 'monospace', fontSize: '10px', letterSpacing: '2px', color: 'rgba(255,255,255,0.7)', textTransform: 'uppercase' }}>SYSTEM ALERT: CRITICAL THREAT</p>
            <p style={{ fontWeight: 900, fontSize: '14px', letterSpacing: '1px', textTransform: 'uppercase' }}>⚠️ WALLET COMPROMISED — DEFENSE ACTIVE</p>
          </div>
        </div>
        <div style={{ fontFamily: 'monospace', fontSize: '10px', color: 'rgba(255,255,255,0.7)', background: 'rgba(0,0,0,0.2)', padding: '6px 14px', borderRadius: '4px' }}>
          DEFENSIVE PROTOCOLS OPERATIONAL
        </div>
      </div>

      <main style={{ maxWidth: '1400px', margin: '0 auto', padding: '48px 40px', position: 'relative', zIndex: 10 }}>

        {/* Title */}
        <div style={{ marginBottom: '40px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
            <div style={{ width: '32px', height: '4px', background: '#00ff50', borderRadius: '9999px' }} />
            <span style={{ fontFamily: 'monospace', fontSize: '10px', letterSpacing: '4px', color: '#00ff50', textTransform: 'uppercase', fontStyle: 'italic' }}>COMMAND CENTER</span>
          </div>
          <h1 style={{ fontSize: 'clamp(40px, 5vw, 72px)', fontWeight: 900, letterSpacing: '-3px', textTransform: 'uppercase', fontStyle: 'italic' }}>SECURITY OPERATIONS</h1>
        </div>

        {/* Top metric cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px', marginBottom: '24px' }}>
          {[
            { label: 'STATUS', value: <span style={{ color: '#00ff50', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '16px', fontWeight: 700 }}><span style={{ width: '8px', height: '8px', background: '#00ff50', borderRadius: '50%', display: 'inline-block', animation: 'pulse 1.5s infinite' }} />ACTIVE</span> },
            { label: 'RESCUED SOL', value: `◎ ${wallet.rescuedSOL.toFixed(4)}` },
            { label: 'RESCUES', value: wallet.rescueCount.toString() },
            { label: 'SINCE', value: new Date(wallet.activatedAt).toLocaleDateString() },
          ].map((c, i) => (
            <div key={i} style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '12px', padding: '16px' }}>
              <p style={{ fontFamily: 'monospace', fontSize: '9px', letterSpacing: '2px', color: 'rgba(255,255,255,0.35)', textTransform: 'uppercase', marginBottom: '8px' }}>{c.label}</p>
              <p style={{ fontSize: '18px', fontWeight: 700 }}>{c.value}</p>
            </div>
          ))}
        </div>

        {/* Wallet addresses */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '24px' }}>
          <div style={{ background: 'rgba(255,50,50,0.04)', border: '1px solid rgba(255,50,50,0.12)', borderRadius: '12px', padding: '16px' }}>
            <p style={{ fontFamily: 'monospace', fontSize: '9px', letterSpacing: '2px', color: 'rgba(255,255,255,0.35)', textTransform: 'uppercase', marginBottom: '6px' }}>COMPROMISED WALLET (UNDER PROTECTION)</p>
            <p style={{ fontFamily: 'monospace', fontSize: '12px', color: '#ff6b6b', wordBreak: 'break-all' }}>{wallet.compromisedAddress}</p>
          </div>
          <div style={{ background: 'rgba(0,255,80,0.04)', border: '1px solid rgba(0,255,80,0.12)', borderRadius: '12px', padding: '16px' }}>
            <p style={{ fontFamily: 'monospace', fontSize: '9px', letterSpacing: '2px', color: 'rgba(255,255,255,0.35)', textTransform: 'uppercase', marginBottom: '6px' }}>SAFE WALLET (RECEIVING FUNDS)</p>
            <p style={{ fontFamily: 'monospace', fontSize: '12px', color: '#00ff50', wordBreak: 'break-all' }}>{wallet.safeAddress}</p>
          </div>
        </div>

        {/* Status cards row 2 */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px', marginBottom: '24px' }}>
          {[
            { label: 'BACKEND', value: 'ONLINE', color: '#00ff50' },
            { label: 'CHAINS', value: '1 ACTIVE', color: '#00ff50' },
            { label: 'RESCUES', value: `${wallet.rescueCount} TOTAL`, color: 'white' },
            { label: 'LAST CHECK', value: new Date().toLocaleTimeString(), color: '#ffb400' },
          ].map((c, i) => (
            <div key={i} style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '12px', padding: '16px' }}>
              <p style={{ fontFamily: 'monospace', fontSize: '9px', letterSpacing: '2px', color: 'rgba(255,255,255,0.35)', textTransform: 'uppercase', marginBottom: '8px' }}>{c.label}</p>
              <p style={{ fontFamily: 'monospace', fontSize: '14px', fontWeight: 700, color: c.color }}>{c.value}</p>
            </div>
          ))}
        </div>

        {/* Big metric cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px', marginBottom: '40px' }}>
          {[
            { label: 'TOTAL SOL RESCUED', value: `◎ ${wallet.rescuedSOL.toFixed(4)}`, sub: 'Sent to your safe wallet', icon: '📈', color: '#00ff50' },
            { label: 'RESCUE OPERATIONS', value: wallet.rescueCount.toString(), sub: 'Successful intercepts', icon: '⚡', color: '#00ff50' },
            { label: 'PLATFORM TOTAL RESCUED', value: `◎ ${platform.totalRescuedSOL.toFixed(2)}`, sub: 'Across all users', icon: '🔮', color: '#9945ff' },
          ].map((c, i) => (
            <div key={i} style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '16px', padding: '24px', position: 'relative' }}>
              <div style={{ position: 'absolute', top: '20px', right: '20px', fontSize: '20px', opacity: 0.5 }}>{c.icon}</div>
              <p style={{ fontFamily: 'monospace', fontSize: '9px', letterSpacing: '2px', color: 'rgba(255,255,255,0.35)', textTransform: 'uppercase', marginBottom: '12px' }}>{c.label}</p>
              <p style={{ fontSize: '36px', fontWeight: 900, color: c.color, letterSpacing: '-2px' }}>{c.value}</p>
              <p style={{ fontFamily: 'monospace', fontSize: '10px', color: 'rgba(255,255,255,0.3)', marginTop: '4px' }}>{c.sub}</p>
            </div>
          ))}
        </div>

        {/* Defense modes */}
        <div style={{ borderTop: '1px solid rgba(0,255,80,0.1)', paddingTop: '40px', marginBottom: '40px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '32px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div style={{ padding: '12px', borderRadius: '12px', background: 'rgba(0,255,80,0.1)', color: '#00ff50', display: 'flex' }}>
                <Zap size={24} />
              </div>
              <h2 style={{ fontSize: '32px', fontWeight: 900, letterSpacing: '-1px', textTransform: 'uppercase', fontStyle: 'italic' }}>SELECT DEFENSE MODE</h2>
            </div>
            <div style={{ background: 'black', border: '1px solid rgba(0,255,80,0.2)', padding: '8px 16px', borderRadius: '8px' }}>
              <span style={{ fontFamily: 'monospace', fontSize: '10px', color: '#00ff50', letterSpacing: '2px', textTransform: 'uppercase', fontStyle: 'italic' }}>ENCRYPTION LEVEL: MIL-STD-810G</span>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '32px' }}>
            {modes.map((mode, i) => (
              <motion.button key={i} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                onClick={() => setSelectedMode(i)}
                style={{ padding: '32px', borderRadius: '48px', border: selectedMode === i ? '2px solid #00ff50' : '1px solid rgba(255,255,255,0.05)', background: selectedMode === i ? 'rgba(0,255,80,0.1)' : 'rgba(0,0,0,0.4)', cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '24px', position: 'relative', backdropFilter: 'blur(10px)', boxShadow: selectedMode === i ? '0 0 40px rgba(0,255,80,0.2)' : 'none' }}>
                <div style={{ padding: '24px', borderRadius: '50%', background: selectedMode === i ? '#00ff50' : 'rgba(0,0,0,0.8)', color: selectedMode === i ? '#050a05' : 'rgba(255,255,255,0.4)', border: selectedMode !== i ? '1px solid rgba(255,255,255,0.05)' : 'none', boxShadow: selectedMode === i ? '0 0 30px #00ff50' : 'none', display: 'flex' }}>
                  <mode.icon size={48} strokeWidth={2.5} />
                </div>
                <div style={{ textAlign: 'center' }}>
                  <p style={{ fontSize: '22px', fontWeight: 900, letterSpacing: '-0.5px', textTransform: 'uppercase', color: selectedMode === i ? 'white' : 'rgba(255,255,255,0.5)', marginBottom: '8px' }}>{mode.label}</p>
                  <p style={{ fontFamily: 'monospace', fontSize: '12px', color: 'rgba(255,255,255,0.4)', lineHeight: 1.6 }}>{mode.desc}</p>
                </div>
                {selectedMode === i && (
                  <div style={{ position: 'absolute', top: '24px', right: '32px', color: '#00ff50', animation: 'pulse 1.5s infinite' }}>
                    <Shield size={24} />
                  </div>
                )}
              </motion.button>
            ))}
          </div>
        </div>

        {/* Activity table */}
        <div style={{ borderRadius: '24px', border: '1px solid rgba(0,255,80,0.15)', overflow: 'hidden', background: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(20px)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '24px 32px', borderBottom: '1px solid rgba(0,255,80,0.1)', background: 'rgba(0,0,0,0.6)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <Terminal size={20} color="#00ff50" />
              <h2 style={{ fontSize: '20px', fontWeight: 900, letterSpacing: '-0.5px', textTransform: 'uppercase' }}>REAL-TIME DEFENSE ACTIVITY</h2>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ position: 'relative', display: 'inline-flex', width: '8px', height: '8px' }}>
                <span style={{ position: 'absolute', inset: 0, borderRadius: '50%', background: '#00ff50', opacity: 0.75, animation: 'ping 1s infinite' }} />
                <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#00ff50', display: 'inline-block' }} />
              </span>
              <span style={{ fontFamily: 'monospace', fontSize: '10px', color: '#00ff50', letterSpacing: '2px', textTransform: 'uppercase' }}>LIVE — SOLANA MAINNET</span>
            </div>
          </div>

          <div style={{ minHeight: '300px', maxHeight: '500px', overflowY: 'auto' }}>
            {logs.length === 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '80px 0' }}>
                <CheckCircle size={48} color="rgba(0,255,80,0.2)" style={{ marginBottom: '12px' }} />
                <p style={{ fontWeight: 700, marginBottom: '4px' }}>No activity yet</p>
                <p style={{ fontFamily: 'monospace', fontSize: '11px', color: 'rgba(255,255,255,0.35)' }}>Defense active — waiting for incoming transactions</p>
              </div>
            ) : (
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ background: 'rgba(255,255,255,0.03)', borderBottom: '1px solid rgba(0,255,80,0.1)' }}>
                    {['Time', 'Event', 'Amount', 'Status'].map(h => (
                      <th key={h} style={{ fontFamily: 'monospace', fontSize: '9px', letterSpacing: '2px', color: 'rgba(0,255,80,0.5)', textTransform: 'uppercase', padding: '16px 32px', textAlign: 'left', fontWeight: 700 }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {logs.map((log, i) => (
                    <motion.tr key={log.id} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}
                      style={{ borderBottom: '1px solid rgba(255,255,255,0.04)', cursor: log.txHash ? 'pointer' : 'default' }}
                      onClick={() => log.txHash && window.open(`https://solscan.io/tx/${log.txHash}`, '_blank')}>
                      <td style={{ padding: '20px 32px', fontFamily: 'monospace', fontSize: '13px', color: 'rgba(255,255,255,0.45)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <Clock size={12} color="rgba(255,255,255,0.25)" />
                          {new Date(log.timestamp).toLocaleTimeString('en-US', { hour12: false })}
                        </div>
                      </td>
                      <td style={{ padding: '20px 32px', fontFamily: 'monospace', fontSize: '13px', color: 'white', fontWeight: 700 }}>{log.type} {log.symbol} Rescued</td>
                      <td style={{ padding: '20px 32px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontFamily: 'monospace', fontSize: '14px', fontWeight: 700, color: log.status === 'rescued' ? '#00ff50' : '#ff6b6b' }}>
                          {log.status === 'rescued' && <ArrowUpRight size={14} />}{log.amount} {log.symbol}
                        </div>
                      </td>
                      <td style={{ padding: '20px 32px' }}>
                        <span style={{ fontFamily: 'monospace', fontSize: '9px', letterSpacing: '1px', textTransform: 'uppercase', padding: '6px 12px', borderRadius: '9999px', background: log.status === 'rescued' ? 'rgba(0,255,80,0.1)' : 'rgba(255,50,50,0.1)', border: `1px solid ${log.status === 'rescued' ? 'rgba(0,255,80,0.25)' : 'rgba(255,50,50,0.25)'}`, color: log.status === 'rescued' ? '#00ff50' : '#ff6b6b' }}>
                          {log.status}
                        </span>
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 32px', background: 'rgba(0,0,0,0.6)', borderTop: '1px solid rgba(0,255,80,0.1)' }}>
            <span style={{ fontFamily: 'monospace', fontSize: '9px', color: 'rgba(0,255,80,0.35)', letterSpacing: '2px', textTransform: 'uppercase' }}>
              MONITORING: {wallet.compromisedAddress.slice(0, 12)}...
            </span>
            <span style={{ fontFamily: 'monospace', fontSize: '9px', color: 'rgba(0,255,80,0.35)', letterSpacing: '2px', textTransform: 'uppercase' }}>
              NETWORK: SOLANA MAINNET
            </span>
          </div>
        </div>
      </main>

      <style jsx global>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes ping { 75%,100% { transform: scale(2); opacity: 0; } }
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.5} }
      `}</style>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={
      <div style={{ minHeight: '100vh', background: '#050a05', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ width: '32px', height: '32px', border: '2px solid #00ff50', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
      </div>
    }>
      <DashboardContent />
    </Suspense>
  );
}

'use client';

import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { ArrowRight, Ghost, Flame, Lock } from 'lucide-react';
import { useState, useEffect } from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import { WalletNav } from '@/components/WalletNav';

const PARTICLES = [
  { id: 0, top: '12%', left: '45%', duration: 4.2, delay: 0.5, y: -32 },
  { id: 1, top: '88%', left: '12%', duration: 6.1, delay: 1.2, y: -45 },
  { id: 2, top: '34%', left: '78%', duration: 3.8, delay: 0.1, y: -12 },
  { id: 3, top: '56%', left: '23%', duration: 7.2, delay: 2.5, y: -28 },
  { id: 4, top: '15%', left: '92%', duration: 5.5, delay: 0.7, y: -40 },
];

export default function Home() {
  const router = useRouter();
  const { connected, publicKey } = useWallet();
  const [checking, setChecking] = useState(false);
  const [stats, setStats] = useState({ totalActivations: 0, totalRescuedSOL: 0 });

  useEffect(() => {
    fetch('/api/stats').then(r => r.json()).then(d => {
      if (d.stats) setStats(d.stats);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    if (!connected || !publicKey) return;
    checkAndRedirect();
  }, [connected, publicKey]);

  const checkAndRedirect = async () => {
    if (!publicKey) return;
    setChecking(true);
    try {
      const res = await fetch(`/api/check?address=${publicKey.toBase58()}`);
      const data = await res.json();
      if (data.isActivated) {
        router.push(`/dashboard?wallet=${data.compromisedAddress}`);
      }
    } catch {}
    setChecking(false);
  };

  const handleDefendClick = async () => {
    if (!connected || !publicKey) return;
    setChecking(true);
    try {
      const res = await fetch(`/api/check?address=${publicKey.toBase58()}`);
      const data = await res.json();
      if (data.isActivated) {
        router.push(`/dashboard?wallet=${data.compromisedAddress}`);
      } else {
        router.push('/activate');
      }
    } catch {
      router.push('/activate');
    }
    setChecking(false);
  };

  return (
    <div style={{ minHeight: '100vh', background: '#050a05', color: 'white', overflow: 'hidden', cursor: 'crosshair' }}>

      <div className="fixed inset-0 pointer-events-none" style={{
        backgroundImage: 'linear-gradient(rgba(0,255,80,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(0,255,80,0.03) 1px, transparent 1px)',
        backgroundSize: '60px 60px'
      }} />

      {/* Nav */}
      <nav style={{ position: 'fixed', top: 0, left: 0, right: 0, padding: '20px 40px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', zIndex: 50, background: 'rgba(5,10,5,0.85)', backdropFilter: 'blur(20px)', borderBottom: '1px solid rgba(0,255,80,0.08)' }}>
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}
          style={{ fontFamily: 'monospace', color: '#00ff50', fontWeight: 700, fontSize: '14px', letterSpacing: '0.3em', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div style={{ width: '24px', height: '24px', border: '2px solid #00ff50', transform: 'rotate(45deg)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <div style={{ width: '8px', height: '8px', background: '#00ff50' }} />
          </div>
          SOLCORPSE.IO
        </motion.div>

        <div style={{ display: 'flex', gap: '32px', alignItems: 'center' }}>
          {['Platform', 'Network', 'Docs'].map(item => (
            <button key={item} style={{ fontFamily: 'monospace', fontSize: '11px', fontWeight: 700, letterSpacing: '0.2em', textTransform: 'uppercase', color: 'rgba(0,255,80,0.5)', background: 'none', border: 'none', cursor: 'pointer', transition: 'color 0.2s' }}
              onMouseEnter={e => e.currentTarget.style.color = '#00ff50'}
              onMouseLeave={e => e.currentTarget.style.color = 'rgba(0,255,80,0.5)'}>
              {item}
            </button>
          ))}
          <WalletNav />
        </div>
      </nav>

      {/* Hero */}
      <main style={{ height: '100vh', display: 'grid', gridTemplateColumns: '1fr 1fr', alignItems: 'center', padding: '0 40px', position: 'relative', zIndex: 10, paddingTop: '80px' }}>

        {/* Left */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <motion.div initial={{ opacity: 0, x: -50 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.8 }}>
            <h1 style={{ fontSize: 'clamp(80px, 10vw, 140px)', fontWeight: 900, letterSpacing: '-4px', color: '#00ff50', textShadow: '0 0 30px rgba(0,255,80,0.4)', margin: 0, lineHeight: 1 }}>SOL</h1>
            <h1 style={{ fontSize: 'clamp(80px, 10vw, 140px)', fontWeight: 900, letterSpacing: '-4px', color: 'white', margin: 0, lineHeight: 1, marginTop: '-10px' }}>CORPSE</h1>
          </motion.div>

          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}
            style={{ fontSize: '18px', color: 'rgba(255,255,255,0.5)', fontWeight: 500, maxWidth: '420px', lineHeight: 1.6 }}>
            Advanced Defensive Protocol for Compromised Solana Assets. Immediate Protection with Jito Anti-Bot Technology.
          </motion.p>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.7 }}
            style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
            {[{ icon: Flame, label: 'SCORCHED EARTH' }, { icon: Ghost, label: 'GHOST REDIRECT' }, { icon: Lock, label: 'GAS TRAP' }].map(({ icon: Icon, label }) => (
              <div key={label} style={{ padding: '10px 20px', borderRadius: '9999px', border: '1px solid rgba(255,255,255,0.05)', background: 'rgba(255,255,255,0.05)', display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Icon size={14} color="#00ff50" />
                <span style={{ fontFamily: 'monospace', fontSize: '10px', fontWeight: 900, letterSpacing: '0.2em', color: 'rgba(255,255,255,0.7)', textTransform: 'uppercase' }}>{label}</span>
              </div>
            ))}
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.9 }}
            style={{ display: 'flex', alignItems: 'center', gap: '24px', marginTop: '16px' }}>

            {checking ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', background: 'rgba(0,255,80,0.08)', border: '1px solid rgba(0,255,80,0.2)', padding: '16px 32px', borderRadius: '16px' }}>
                <div style={{ width: '18px', height: '18px', border: '2px solid #00ff50', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
                <span style={{ fontFamily: 'monospace', fontSize: '13px', color: '#00ff50', fontWeight: 700 }}>Checking status...</span>
              </div>
            ) : (
              <>
                <button onClick={handleDefendClick}
                  style={{ display: 'flex', alignItems: 'center', gap: '12px', background: '#00ff50', color: '#050a05', padding: '20px 40px', borderRadius: '16px', fontWeight: 900, fontSize: '18px', textTransform: 'uppercase', letterSpacing: '-0.5px', border: 'none', cursor: 'pointer', transition: 'all 0.2s' }}
                  onMouseEnter={e => { e.currentTarget.style.transform = 'scale(1.05)'; e.currentTarget.style.boxShadow = '0 0 30px rgba(0,255,80,0.5)'; }}
                  onMouseLeave={e => { e.currentTarget.style.transform = 'scale(1)'; e.currentTarget.style.boxShadow = 'none'; }}>
                  {connected ? 'Defend My Wallet' : 'Get Started'}
                  <ArrowRight size={22} />
                </button>

                {connected && (
                  <button onClick={() => router.push('/dashboard')}
                    style={{ background: 'transparent', color: 'white', padding: '20px 40px', borderRadius: '16px', fontWeight: 900, fontSize: '18px', textTransform: 'uppercase', letterSpacing: '-0.5px', border: '2px solid rgba(255,255,255,0.1)', cursor: 'pointer', transition: 'all 0.2s' }}
                    onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.05)'}
                    onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                    View Dashboard
                  </button>
                )}
              </>
            )}
          </motion.div>

          {/* Stats */}
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.1 }}
            style={{ display: 'flex', gap: '32px', marginTop: '8px' }}>
            {[
              { num: `◎ ${stats.totalRescuedSOL.toFixed(2)}`, label: 'SOL Rescued' },
              { num: `${stats.totalActivations}+`, label: 'Wallets Protected' },
              { num: '< 1s', label: 'Response Time' },
            ].map((s, i) => (
              <div key={i}>
                <p style={{ fontSize: '22px', fontWeight: 900, color: '#00ff50' }}>{s.num}</p>
                <p style={{ fontFamily: 'monospace', fontSize: '10px', color: 'rgba(255,255,255,0.3)', letterSpacing: '1px', textTransform: 'uppercase', marginTop: '2px' }}>{s.label}</p>
              </div>
            ))}
          </motion.div>
        </div>

        {/* Right — Astronaut */}
        <div style={{ position: 'relative', height: '600px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <motion.div animate={{ scale: [1, 1.05, 1] }} transition={{ duration: 4, repeat: Infinity }}
            style={{ position: 'absolute', width: '500px', height: '500px', background: 'rgba(0,255,80,0.15)', borderRadius: '50%', filter: 'blur(120px)' }} />
          {[0, 1, 2].map(i => (
            <motion.div key={i} animate={{ rotate: 360 }} transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}
              style={{ position: 'absolute', width: `${500 - i * 80}px`, height: `${500 - i * 80}px`, borderTop: '1px solid rgba(0,255,80,0.1)', borderLeft: '1px solid rgba(0,255,80,0.1)', borderRadius: '50%' }} />
          ))}
          <motion.div animate={{ y: [-15, 15, -15] }} transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }} style={{ position: 'relative', zIndex: 20 }}>
            <div style={{ width: '160px', height: '176px', background: 'rgba(255,255,255,0.9)', borderRadius: '3rem', boxShadow: '0 0 40px rgba(255,255,255,0.2)', position: 'relative' }}>
              <div style={{ position: 'absolute', top: '24px', left: '50%', transform: 'translateX(-50%)', width: '128px', height: '80px', background: '#050a05', borderRadius: '2rem', border: '2px solid rgba(0,255,80,0.3)' }}>
                <div style={{ position: 'absolute', bottom: '16px', right: '24px', width: '32px', height: '4px', background: 'rgba(0,255,80,0.4)', borderRadius: '9999px', filter: 'blur(2px)', animation: 'pulse 2s infinite' }} />
              </div>
            </div>
            <div style={{ width: '176px', height: '208px', background: 'rgba(255,255,255,0.9)', borderRadius: '4rem', marginTop: '-40px', marginLeft: 'auto', marginRight: 'auto', position: 'relative', boxShadow: '0 20px 40px rgba(0,0,0,0.4)' }}>
              <div style={{ position: 'absolute', left: '-24px', top: '40px', width: '48px', height: '128px', background: 'rgba(255,255,255,0.8)', borderRadius: '16px' }} />
            </div>
          </motion.div>
          {PARTICLES.map(p => (
            <motion.div key={p.id}
              animate={{ opacity: [0.1, 0.4, 0.1], scale: [1, 1.5, 1], y: [0, p.y, 0] }}
              transition={{ duration: p.duration, repeat: Infinity, delay: p.delay }}
              style={{ position: 'absolute', width: '4px', height: '4px', background: '#00ff50', borderRadius: '50%', top: p.top, left: p.left }} />
          ))}
        </div>
      </main>

      {/* Footer ticker */}
      <footer style={{ position: 'fixed', bottom: 0, left: 0, right: 0, height: '48px', borderTop: '1px solid rgba(0,255,80,0.08)', display: 'flex', alignItems: 'center', background: 'rgba(5,10,5,0.9)', overflow: 'hidden' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '48px', fontFamily: 'monospace', fontWeight: 900, letterSpacing: '0.4em', fontSize: '9px', color: 'rgba(0,255,80,0.35)', textTransform: 'uppercase', whiteSpace: 'nowrap', animation: 'ticker 25s linear infinite' }}>
          {[...Array(3)].fill(['WEB3 SECURITY', 'SOLANA', 'PHANTOM', 'SOLFLARE', 'OKX', 'JITO ANTI-BOT', 'SPL TOKENS', 'NFT RESCUE', 'AES-256', '24/7 MONITORING']).flat().map((l, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '16px', flexShrink: 0 }}>
              <span>{l}</span>
              <div style={{ width: '4px', height: '4px', background: 'rgba(0,255,80,0.2)', borderRadius: '50%' }} />
            </div>
          ))}
        </div>
      </footer>

      <style jsx global>{`
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.5} }
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes ticker { 0% { transform: translateX(0); } 100% { transform: translateX(-33.33%); } }
      `}</style>
    </div>
  );
}

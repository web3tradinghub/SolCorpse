'use client';

import { useState, useRef, useEffect } from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import { useWalletModal } from '@solana/wallet-adapter-react-ui';
import { useRouter } from 'next/navigation';
import { Bell, ChevronDown, LogOut, LayoutDashboard, Copy, Check } from 'lucide-react';

export function WalletNav() {
  const { connected, publicKey, disconnect } = useWallet();
  const { setVisible } = useWalletModal();
  const router = useRouter();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [notifications] = useState(2); // badge count
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Outside click close
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const copyAddress = () => {
    if (!publicKey) return;
    navigator.clipboard.writeText(publicKey.toBase58());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const shortAddress = publicKey
    ? `${publicKey.toBase58().slice(0, 4)}...${publicKey.toBase58().slice(-4)}`
    : '';

  if (!connected) {
    return (
      <button
        onClick={() => setVisible(true)}
        style={{
          fontFamily: 'monospace', fontSize: '11px', fontWeight: 700,
          letterSpacing: '0.2em', textTransform: 'uppercase',
          color: '#00ff50', background: 'none',
          border: '1px solid rgba(0,255,80,0.3)',
          borderRadius: '9999px', padding: '8px 20px', cursor: 'pointer',
          transition: 'all 0.2s',
        }}
        onMouseEnter={e => { e.currentTarget.style.background = 'rgba(0,255,80,0.1)'; e.currentTarget.style.borderColor = '#00ff50'; }}
        onMouseLeave={e => { e.currentTarget.style.background = 'none'; e.currentTarget.style.borderColor = 'rgba(0,255,80,0.3)'; }}>
        Connect Wallet
      </button>
    );
  }

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>

      {/* Notification Bell */}
      <button
        onClick={() => router.push('/dashboard')}
        style={{ position: 'relative', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '50%', width: '36px', height: '36px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', transition: 'all 0.2s' }}
        onMouseEnter={e => e.currentTarget.style.borderColor = 'rgba(0,255,80,0.4)'}
        onMouseLeave={e => e.currentTarget.style.borderColor = 'rgba(255,255,255,0.08)'}>
        <Bell size={15} color="rgba(255,255,255,0.6)" />
        {notifications > 0 && (
          <div style={{ position: 'absolute', top: '-4px', right: '-4px', width: '16px', height: '16px', background: '#ff4444', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '9px', fontWeight: 700, color: 'white', fontFamily: 'monospace' }}>
            {notifications}
          </div>
        )}
      </button>

      {/* Wallet Dropdown */}
      <div ref={dropdownRef} style={{ position: 'relative' }}>
        <button
          onClick={() => setDropdownOpen(!dropdownOpen)}
          style={{
            display: 'flex', alignItems: 'center', gap: '8px',
            background: 'rgba(0,255,80,0.08)', border: '1px solid rgba(0,255,80,0.25)',
            borderRadius: '9999px', padding: '8px 16px', cursor: 'pointer', transition: 'all 0.2s',
          }}
          onMouseEnter={e => e.currentTarget.style.background = 'rgba(0,255,80,0.15)'}
          onMouseLeave={e => e.currentTarget.style.background = 'rgba(0,255,80,0.08)'}>
          {/* Green dot */}
          <div style={{ width: '8px', height: '8px', background: '#00ff50', borderRadius: '50%', animation: 'pulse-dot 2s infinite' }} />
          <span style={{ fontFamily: 'monospace', fontSize: '12px', fontWeight: 700, color: '#00ff50', letterSpacing: '1px' }}>
            {shortAddress}
          </span>
          <ChevronDown size={13} color="#00ff50" style={{ transition: 'transform 0.2s', transform: dropdownOpen ? 'rotate(180deg)' : 'rotate(0deg)' }} />
        </button>

        {/* Dropdown Menu */}
        {dropdownOpen && (
          <div style={{
            position: 'absolute', top: 'calc(100% + 8px)', right: 0,
            background: '#0a0f0a', border: '1px solid rgba(0,255,80,0.2)',
            borderRadius: '16px', padding: '8px', minWidth: '220px',
            boxShadow: '0 20px 40px rgba(0,0,0,0.5)',
            zIndex: 100,
          }}>
            {/* Full address */}
            <div style={{ padding: '10px 14px', borderBottom: '1px solid rgba(255,255,255,0.06)', marginBottom: '6px' }}>
              <p style={{ fontFamily: 'monospace', fontSize: '9px', color: 'rgba(255,255,255,0.3)', letterSpacing: '2px', textTransform: 'uppercase', marginBottom: '4px' }}>Connected Wallet</p>
              <p style={{ fontFamily: 'monospace', fontSize: '11px', color: 'rgba(255,255,255,0.6)', wordBreak: 'break-all' }}>
                {publicKey?.toBase58().slice(0, 16)}...
              </p>
            </div>

            {/* Copy Address */}
            <button
              onClick={copyAddress}
              style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 14px', background: 'none', border: 'none', cursor: 'pointer', borderRadius: '10px', transition: 'background 0.15s' }}
              onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.05)'}
              onMouseLeave={e => e.currentTarget.style.background = 'none'}>
              {copied ? <Check size={15} color="#00ff50" /> : <Copy size={15} color="rgba(255,255,255,0.5)" />}
              <span style={{ fontFamily: 'monospace', fontSize: '12px', color: copied ? '#00ff50' : 'rgba(255,255,255,0.7)', fontWeight: 600 }}>
                {copied ? 'Copied!' : 'Copy Address'}
              </span>
            </button>

            {/* Dashboard */}
            <button
              onClick={() => { router.push('/dashboard'); setDropdownOpen(false); }}
              style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 14px', background: 'none', border: 'none', cursor: 'pointer', borderRadius: '10px', transition: 'background 0.15s' }}
              onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.05)'}
              onMouseLeave={e => e.currentTarget.style.background = 'none'}>
              <LayoutDashboard size={15} color="rgba(255,255,255,0.5)" />
              <span style={{ fontFamily: 'monospace', fontSize: '12px', color: 'rgba(255,255,255,0.7)', fontWeight: 600 }}>Dashboard</span>
            </button>

            {/* Divider */}
            <div style={{ height: '1px', background: 'rgba(255,255,255,0.06)', margin: '6px 0' }} />

            {/* Disconnect */}
            <button
              onClick={() => { disconnect(); setDropdownOpen(false); }}
              style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 14px', background: 'none', border: 'none', cursor: 'pointer', borderRadius: '10px', transition: 'background 0.15s' }}
              onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,50,50,0.08)'; }}
              onMouseLeave={e => e.currentTarget.style.background = 'none'}>
              <LogOut size={15} color="#ff6b6b" />
              <span style={{ fontFamily: 'monospace', fontSize: '12px', color: '#ff6b6b', fontWeight: 600 }}>Disconnect</span>
            </button>
          </div>
        )}
      </div>

      <style jsx global>{`
        @keyframes pulse-dot {
          0%, 100% { opacity: 1; box-shadow: 0 0 0 0 rgba(0,255,80,0.4); }
          50% { opacity: 0.8; box-shadow: 0 0 0 4px rgba(0,255,80,0); }
        }
      `}</style>
    </div>
  );
}

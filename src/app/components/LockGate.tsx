"use client";

import React, { useState, useEffect } from 'react';
import { Lock, ShieldAlert, Zap, Settings, Key, UserCheck } from 'lucide-react';

export default function LockGate({ children }: { children: React.ReactNode }) {
  const [mode, setMode] = useState<'login' | 'owner-auth' | 'change-key'>('login');
  const [accessCode, setAccessCode] = useState('');
  const [masterCode, setMasterCode] = useState('');
  const [newKey, setNewKey] = useState('');
  const [isGranted, setIsGranted] = useState(false);
  const [error, setError] = useState(false);
  const [isMounted, setIsMounted] = useState(false);

  // Master Key is hardcoded for the owner
  const OWNER_MASTER_KEY = "wtfdudethatwascool"; 

  useEffect(() => {
    setIsMounted(true);
    const granted = sessionStorage.getItem('q_access_granted');
    if (granted === 'true') {
      setIsGranted(true);
    }
  }, []);

  const getSecretKey = () => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('q_terminal_key') || "7777";
    }
    return "7777";
  };

  const handleVerify = (e: React.FormEvent) => {
    e.preventDefault();
    const SECRET_KEY = getSecretKey();
    if (accessCode === SECRET_KEY) {
      setIsGranted(true);
      sessionStorage.setItem('q_access_granted', 'true');
      setError(false);
    } else {
      setError(true);
      setAccessCode('');
      setTimeout(() => setError(false), 2000);
    }
  };

  const handleOwnerAuth = (e: React.FormEvent) => {
    e.preventDefault();
    if (masterCode === OWNER_MASTER_KEY) {
      setMode('change-key');
      setError(false);
    } else {
      setError(true);
      setMasterCode('');
      setTimeout(() => setError(false), 2000);
    }
  };

  const handleChangeKey = (e: React.FormEvent) => {
    e.preventDefault();
    if (newKey.length === 4) {
      localStorage.setItem('q_terminal_key', newKey);
      setMode('login');
      setNewKey('');
      setAccessCode('');
      alert("Terminal access key updated successfully.");
    } else {
      setError(true);
      setTimeout(() => setError(false), 2000);
    }
  };

  if (!isMounted) return null;

  if (isGranted) return <>{children}</>;

  return (
    <div className="min-h-screen flex items-center justify-center p-6 relative overflow-hidden bg-[#050000]">
      {/* Professional & Dangerous Background - STATIC */}
      <div 
        className="absolute inset-0 z-0 bg-cover bg-center" 
        style={{ backgroundImage: "linear-gradient(rgba(0,0,0,0.8), rgba(0,0,0,0.9)), url('/pro-danger.jpg')" }}
      ></div>
      
      {/* High-Contrast Hazard Overlay */}
      <div className="absolute inset-0 z-1 opacity-[0.15] pointer-events-none bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] mix-blend-overlay"></div>
      
      {/* Deep Red Static Glow */}
      <div className="absolute inset-0 z-2 overflow-hidden pointer-events-none opacity-40">
         <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_50%_50%,rgba(220,38,38,0.3),transparent_70%)]"></div>
      </div>

      <div className={`max-w-md w-full bg-black/95 backdrop-blur-3xl rounded-sm p-10 border-2 border-red-900 transition-all duration-300 relative ${error ? 'shake border-red-500 shadow-[0_0_80px_rgba(255,0,0,0.3)]' : 'shadow-[0_0_60px_rgba(0,0,0,1)]'}`}>
        {/* Aggressive Corner Brackets */}
        <div className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-red-600"></div>
        <div className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-red-600"></div>
        <div className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-red-600"></div>
        <div className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-red-600"></div>

        <div className="flex flex-col items-center space-y-10 relative z-10">
          
          {/* Static Danger Icon */}
          <div className="relative">
            <div className={`absolute -inset-10 rounded-full blur-3xl opacity-20 ${mode === 'login' ? 'bg-red-600' : 'bg-indigo-600'}`}></div>
            <div className={`relative p-8 border-4 rounded-full bg-black shadow-[inset_0_0_30px_rgba(255,0,0,0.25)] ${mode === 'login' ? 'border-red-600' : 'border-indigo-600'}`}>
               {mode === 'login' && <Lock size={56} className={error ? 'text-red-600' : 'text-white'} strokeWidth={3} />}
               {mode === 'owner-auth' && <UserCheck size={56} className="text-indigo-400" strokeWidth={3} />}
               {mode === 'change-key' && <Key size={56} className="text-emerald-400" strokeWidth={3} />}
            </div>
          </div>

          <div className="text-center space-y-6">
            <div className="space-y-2">
              <h1 className="text-3xl font-black uppercase tracking-[0.4em] text-white drop-shadow-[0_0_12px_rgba(255,255,255,0.2)]">
                {mode === 'login' ? 'ACCESS DENIED' : mode === 'owner-auth' ? 'OWNER AUTH' : 'CORE RE-KEY'}
              </h1>
              <p className={`text-[8px] font-black uppercase tracking-[0.4em] ${mode === 'login' ? 'text-red-600/80' : 'text-indigo-400/80'}`}>
                {mode === 'login' ? 'Secure Node 07: Authentication Required' : 'Authorization Level: Master'}
              </p>
            </div>

            <div className="pt-2">
              <p className="title-3d-small text-[14px] leading-tight text-center whitespace-nowrap">
                Powerd&nbsp;by&nbsp;七组&nbsp;Q&nbsp;十七雷星
              </p>
            </div>
          </div>

          {mode === 'login' && (
            <form onSubmit={handleVerify} className="w-full space-y-6">
              <div className="relative">
                <input
                  type="password"
                  className="w-full bg-black border-b-2 border-white/10 p-4 text-center text-2xl font-black tracking-[1em] focus:border-red-500 outline-none transition-all placeholder-white/5"
                  placeholder="****"
                  value={accessCode}
                  onChange={(e) => setAccessCode(e.target.value)}
                  maxLength={4}
                  autoFocus
                />
                {error && (
                  <div className="absolute -bottom-6 left-0 w-full text-center">
                     <span className="text-[9px] font-black text-red-600 uppercase tracking-widest">Invalid Encryption Key</span>
                  </div>
                )}
              </div>

              <button
                type="submit"
                className="w-full py-4 bg-red-600 text-black font-black uppercase tracking-[0.4em] hover:bg-red-500 transition-all shadow-[0_0_20px_rgba(255,0,0,0.3)] flex items-center justify-center space-x-3"
              >
                <Zap size={16} fill="currentColor" />
                <span>Verify Access</span>
              </button>

              <button
                type="button"
                onClick={() => setMode('owner-auth')}
                className="w-full text-white/20 hover:text-white/40 text-[10px] font-bold uppercase tracking-[0.2em] flex items-center justify-center gap-2 pt-2 transition-colors"
              >
                <Settings size={12} /> Owner Settings
              </button>
            </form>
          )}

          {mode === 'owner-auth' && (
            <form onSubmit={handleOwnerAuth} className="w-full space-y-6">
              <div className="relative">
                <input
                  type="password"
                  className="w-full bg-black border-b-2 border-white/10 p-4 text-center text-xl font-black tracking-[0.5em] focus:border-indigo-500 outline-none transition-all placeholder-white/5"
                  placeholder="MASTER KEY"
                  value={masterCode}
                  onChange={(e) => setMasterCode(e.target.value)}
                  autoFocus
                />
                {error && (
                  <div className="absolute -bottom-6 left-0 w-full text-center">
                     <span className="text-[9px] font-black text-red-500 uppercase tracking-widest">Master Auth Failed</span>
                  </div>
                )}
              </div>

              <div className="flex gap-4">
                <button
                  type="button"
                  onClick={() => setMode('login')}
                  className="flex-1 py-4 bg-white/5 border border-white/10 text-white font-black uppercase tracking-widest text-[10px] hover:bg-white/10"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-[2] py-4 bg-indigo-600 text-white font-black uppercase tracking-widest text-[10px] hover:bg-indigo-500 transition-all shadow-[0_0_20px_rgba(99,102,241,0.3)]"
                >
                  Authorize Owner
                </button>
              </div>
            </form>
          )}

          {mode === 'change-key' && (
            <form onSubmit={handleChangeKey} className="w-full space-y-6">
              <div className="space-y-2 text-center">
                <p className="text-[10px] text-emerald-400 font-bold uppercase tracking-widest">Set New 4-Digit Access Key</p>
                <input
                  type="text"
                  className="w-full bg-black border-b-2 border-emerald-500/50 p-4 text-center text-3xl font-black tracking-[1em] focus:border-emerald-500 outline-none transition-all"
                  placeholder="0000"
                  value={newKey}
                  onChange={(e) => setNewKey(e.target.value.replace(/\D/g, ''))}
                  maxLength={4}
                  autoFocus
                />
              </div>

              <button
                type="submit"
                className="w-full py-4 bg-emerald-600 text-black font-black uppercase tracking-[0.4em] hover:bg-emerald-500 transition-all shadow-[0_0_20px_rgba(16,185,129,0.3)]"
              >
                Apply New Key
              </button>
            </form>
          )}

        </div>
      </div>

      <style jsx>{`
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-10px); }
          75% { transform: translateX(10px); }
        }
        .shake {
          animation: shake 0.2s ease-in-out 0s 2;
        }
      `}</style>
    </div>
  );
}

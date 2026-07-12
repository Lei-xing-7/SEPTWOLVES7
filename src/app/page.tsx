"use client";

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { Upload, CheckCircle, XCircle, Trash2, Plus, Zap, Shield, Database, LayoutDashboard, Terminal, Activity, RefreshCw } from 'lucide-react';
import { createWorker } from 'tesseract.js';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const parseDeposits = (text: string) => {
  const lines = text.split('\n');
  const data: Record<string, number> = {};
  lines.forEach(line => {
    const cleanLine = line.trim();
    if (!cleanLine) return;
    const qMatch = cleanLine.match(/Q\d+/i);
    if (qMatch) {
      const code = qMatch[0].toUpperCase();
      const afterQ = cleanLine.substring(cleanLine.indexOf(qMatch[0]) + qMatch[0].length);
      // Maximum "Blind" parsing: find the FIRST numeric value after the Q code
      const amountMatch = afterQ.replace(/,/g, '').match(/\d+(?:\.\d+)?/);
      if (amountMatch) {
        data[code] = (data[code] || 0) + parseFloat(amountMatch[0]);
      }
    }
  });
  return data;
};

const parseWithdrawals = (text: string) => {
  const lines = text.split('\n');
  const data: Record<string, number> = {};
  lines.forEach(line => {
    const cleanLine = line.trim();
    if (!cleanLine) return;
    const qMatch = cleanLine.match(/Q\d+/i);
    if (qMatch) {
      const code = qMatch[0].toUpperCase();
      const afterQ = cleanLine.substring(cleanLine.indexOf(qMatch[0]) + qMatch[0].length);
      // Maximum "Blind" parsing: find the FIRST numeric value after the Q code
      const amountMatch = afterQ.replace(/,/g, '').match(/\d+(?:\.\d+)?/);
      if (amountMatch) {
        data[code] = (data[code] || 0) + parseFloat(amountMatch[0]);
      }
    }
  });
  return data;
};

export default function CyberCommandCenter() {
  const DEFAULT_TEAMS: string[][] = [
    ['Q22', 'Q46', 'Q43'],
    ['Q38', 'Q47', 'Q33'],
    ['Q17', 'Q59', 'Q6'],
    ['Q35', 'Q67', 'Q20'],
    ['Q24', 'Q39', 'Q44'],
    ['Q5',  'Q7',  'Q54'],
    ['Q4',  'Q63', 'Q6'],
    ['Q52', 'Q37', 'Q54'],
    ['Q18', 'Q14', 'Q3'],
    ['Q57', 'Q73', 'Q51'],
    ['Q28', 'Q61', 'Q64'],
    ['Q41', 'Q66', 'Q65'],
  ];

  const [teamGroups, setTeamGroups] = useState<string[][]>(DEFAULT_TEAMS);
  const [depositText, setDepositText] = useState('');
  const [withdrawalP1Text, setWithdrawalP1Text] = useState('');
  const [withdrawalP2Text, setWithdrawalP2Text] = useState('');
  const [lateDepositText, setLateDepositText] = useState('');
  const [lateWithdrawalP1Text, setLateWithdrawalP1Text] = useState('');
  const [lateWithdrawalP2Text, setLateWithdrawalP2Text] = useState('');
  const [reportedData, setReportedData] = useState<Record<number, { q: string, d: string, w: string }>>({});
  const [isProcessingOcr, setIsProcessingOcr] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem('ledger_teams_cyber_v1');
    if (saved) try { setTeamGroups(JSON.parse(saved)); } catch (e) {}
  }, []);

  const results = useMemo(() => {
    const deposits = parseDeposits(depositText);
    const w1 = parseWithdrawals(withdrawalP1Text);
    const w2 = parseWithdrawals(withdrawalP2Text);
    const ld = parseDeposits(lateDepositText);
    const lw1 = parseWithdrawals(lateWithdrawalP1Text);
    const lw2 = parseWithdrawals(lateWithdrawalP2Text);

    return teamGroups.map((group, index) => {
      let actualD = 0; let actualWP1 = 0; let actualWP2 = 0;
      const wp1Breakdown: { code: string; value: number }[] = [];
      const w2Breakdown: { code: string; value: number }[] = [];
      const dBreakdown: { code: string; value: number }[] = [];

      group.forEach(code => {
        const c = code.trim().toUpperCase();
        const dv = (deposits[c] || 0) + (ld[c] || 0);
        const p1 = (w1[c] || 0) + (lw1[c] || 0);
        const p2 = (w2[c] || 0) + (lw2[c] || 0);
        actualD += dv;
        actualWP1 += p1;
        actualWP2 += p2;
        if (dv > 0) dBreakdown.push({ code: c, value: dv });
        if (p1 > 0) wp1Breakdown.push({ code: c, value: p1 });
        if (p2 > 0) w2Breakdown.push({ code: c, value: p2 });
      });

      const actualQ = Math.floor(actualWP1 / 8);
      const actualW = actualWP1 + actualWP2;
      const reported = reportedData[index] || { q: '0', d: '0', w: '0' };
      return {
        group: group.join('/'),
        reportedQ: parseInt(reported.q || '0'), actualQ, rawWP1: actualWP1, wp1Breakdown,
        reportedD: parseFloat(reported.d || '0'), actualD, roundedD: Math.round(actualD), dBreakdown,
        reportedW: parseFloat(reported.w || '0'), actualW, roundedW: Math.round(actualW), w2Breakdown,
      };
    });
  }, [teamGroups, depositText, withdrawalP1Text, withdrawalP2Text, lateDepositText, lateWithdrawalP1Text, lateWithdrawalP2Text, reportedData]);

  const parseKillerText = (text: string) => {
    const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 0);
    const newReported = { ...reportedData };
    lines.forEach(line => {
      const parts = line.split(/\t+|\s{2,}/).filter(p => p.trim().length > 0);
      if (parts.length < 3) return;
      const teamPart = parts[0];
      const qCodeMatch = teamPart.match(/Q\d+/i);
      if (!qCodeMatch) return;
      const qCode = qCodeMatch[0].toUpperCase();
      const groupIndex = teamGroups.findIndex(g => g.some(c => c.toUpperCase() === qCode));
      if (groupIndex === -1) return;
      const qVal = parts[2] ? parts[2].replace(/,/g, '') : '0';
      const dVal = parts[10] ? parts[10].replace(/,/g, '') : '0';
      const wVal = parts[11] ? parts[11].replace(/,/g, '') : '0';
      newReported[groupIndex] = { q: qVal, d: dVal, w: wVal };
    });
    setReportedData(newReported);
  };

  const handleOcr = async (file: File, type: string) => {
    setIsProcessingOcr(true);
    try {
      const worker = await createWorker('eng');
      const { data: { text } } = await worker.recognize(file);
      await worker.terminate();
      if (type === 'deposit') setDepositText(prev => prev + '\n' + text);
      else if (type === 'withdrawalP1') setWithdrawalP1Text(prev => prev + '\n' + text);
      else if (type === 'withdrawalP2') setWithdrawalP2Text(prev => prev + '\n' + text);
      else if (type === 'killer') parseKillerText(text);
    } catch (error) {} finally { setIsProcessingOcr(false); }
  };

  return (
    <div className="min-h-screen p-8 widescreen relative overflow-hidden scanlines">
      {/* Ambient living grid */}
      <div className="ambient-grid"></div>

      {/* Background Glow Spill */}
      <div className="glow-spill w-[600px] h-[600px] bg-purple-600 top-[-10%] left-[-5%]"></div>
      <div className="glow-spill w-[600px] h-[600px] bg-cyan-600 top-[10%] right-[-5%]"></div>
      <div className="glow-spill w-[700px] h-[700px] bg-red-600 bottom-[-20%] left-1/2 -translate-x-1/2"></div>

      <div className="max-w-[1920px] mx-auto space-y-8 relative z-10">
        
        {/* Header */}
        <header className="flex items-center justify-between border-b-2 border-white/10 pb-6">
          <div className="flex items-center space-x-6">
            <div className="relative">
              <div className="absolute -inset-2 bg-red-600/40 rounded-lg blur-md animate-pulse"></div>
              <div className="relative h-14 w-14 border-2 border-red-500 rounded-lg p-1 bg-black shadow-[0_0_20px_rgba(255,0,0,0.4)]">
                <img src="/logo.png" alt="Q" className="h-full w-full object-contain" />
              </div>
            </div>
            <div className="flex flex-col">
              <h1 className="title-3d text-4xl md:text-5xl lg:text-6xl leading-none">Q&nbsp;TEAM&nbsp;SEVEN</h1>
              <div className="flex items-center space-x-3 mt-1">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75 animate-ping"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                </span>
                <span className="font-mono-cyber text-[10px] text-emerald-400 uppercase tracking-[0.3em]">System Online · Node 07</span>
              </div>
            </div>
          </div>
          <div className="flex items-center space-x-4">
            <Link href="/developer" className="group px-6 py-3 bg-cyan-600/10 border-2 border-cyan-500 text-cyan-400 font-display font-bold uppercase tracking-[0.2em] text-sm hover:bg-cyan-500 hover:text-black transition-all duration-300 rounded-sm">
              <span className="group-hover:tracking-[0.3em] transition-all">Developer Report</span>
            </Link>
            <div className="px-6 py-3 bg-purple-600/20 border-2 border-purple-500 text-purple-300 font-display font-bold uppercase tracking-[0.2em] text-sm rounded-sm cursor-default shadow-[0_0_15px_rgba(157,0,255,0.3)]">
              Professional Dashboard
            </div>
          </div>
        </header>

        {/* Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-10 items-start">
          
          {/* LEFT: Teams Configuration (Purple) */}
          <div className="laser-panel neon-border-purple p-6 flex flex-col min-h-[600px]">
            <div className="flex items-center justify-between mb-6 pb-4 border-b border-purple-500/30">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-purple-500/20 border border-purple-500/40 rounded-md">
                  <Terminal className="text-purple-400" size={18} />
                </div>
                <div>
                  <h2 className="font-display text-lg font-bold uppercase tracking-[0.2em] text-white">Teams Registry</h2>
                  <p className="font-mono-cyber text-[9px] text-purple-400/70 uppercase tracking-widest">{teamGroups.length} units active</p>
                </div>
              </div>
              <button
                onClick={() => setTeamGroups([...teamGroups, ['NEW']])}
                title="Add new team group"
                className="flex items-center justify-center h-9 w-9 bg-purple-500 text-black font-black rounded-md hover:scale-110 hover:bg-purple-400 transition-all shadow-[0_0_12px_rgba(157,0,255,0.5)]"
              >
                <Plus size={18} strokeWidth={3} />
              </button>
            </div>

            <div className="flex-1 space-y-2 max-h-[440px] overflow-y-auto custom-scrollbar pr-2 mb-5">
              {teamGroups.map((group, idx) => (
                <div key={idx} className="group relative flex items-center gap-2 bg-black/50 p-2 border border-purple-500/20 hover:border-purple-400/70 hover:bg-black/70 transition-all rounded-sm">
                  <span className="flex items-center justify-center h-7 w-7 bg-purple-500/20 border border-purple-500/40 text-purple-300 font-mono-cyber text-[10px] font-black rounded-sm shrink-0">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <input 
                    className="flex-1 min-w-0 bg-transparent border-none font-mono-cyber text-xs tracking-wider text-white focus:outline-none focus:text-purple-200"
                    value={group.join('/')}
                    placeholder="Q##/Q##/Q##"
                    onChange={(e) => {
                      const next = [...teamGroups];
                      next[idx] = e.target.value.split(/[/, ]+/).map(s => s.trim().toUpperCase()).filter(c => c.length > 0);
                      setTeamGroups(next);
                    }}
                  />
                  <button
                    onClick={() => setTeamGroups([...teamGroups.slice(0, idx), ...teamGroups.slice(idx + 1)])}
                    title="Remove this team"
                    className="flex items-center justify-center h-7 w-7 bg-red-500/10 border border-red-500/30 text-red-400 hover:bg-red-500 hover:text-black hover:border-red-500 rounded-sm transition-all shrink-0"
                  >
                    <Trash2 size={12} strokeWidth={2.5} />
                  </button>
                </div>
              ))}
              {teamGroups.length === 0 && (
                <div className="text-center py-10 font-mono-cyber text-[10px] text-purple-400/40 uppercase tracking-widest">No units registered</div>
              )}
            </div>

            <div className="space-y-2">
              <button 
                onClick={() => localStorage.setItem('ledger_teams_cyber_v1', JSON.stringify(teamGroups))}
                className="btn-cyber-purple w-full text-sm"
              >
                SYNC TEAMS
              </button>
              <button
                onClick={() => {
                  if (confirm('Reset teams to the original 12-unit default roster?')) {
                    setTeamGroups(DEFAULT_TEAMS.map(g => [...g]));
                    localStorage.setItem('ledger_teams_cyber_v1', JSON.stringify(DEFAULT_TEAMS));
                  }
                }}
                title="Restore default 12-team roster"
                className="w-full py-2 bg-transparent border border-white/10 text-white/50 font-mono-cyber text-[10px] uppercase tracking-widest hover:border-white/30 hover:text-white transition-all rounded-sm"
              >
                ↻ Reset Defaults
              </button>
            </div>
          </div>

          {/* CENTER: Forged emblem plaque */}
          <div className="lg:col-span-2 flex flex-col items-center justify-center">
            <div className="relative flex flex-col items-center">
              {/* Ambient halos */}
              <div className="absolute -inset-16 bg-red-600/15 blur-[120px] rounded-full animate-pulse pointer-events-none"></div>
              <div className="absolute inset-x-8 top-1/3 h-48 bg-[#ff003c]/10 blur-[90px] rounded-full pointer-events-none"></div>

              {/* Plaque + shield */}
              <div className="logo-plaque group">
                <span className="hud-corner tl"></span>
                <span className="hud-corner tr"></span>
                <span className="hud-corner bl"></span>
                <span className="hud-corner br"></span>
                <span className="scan-line"></span>
                <img
                  src="/logo.png"
                  alt="Q Team Seven"
                  className="logo-float w-[280px] md:w-[340px] lg:w-[400px] h-auto object-contain select-none"
                  draggable={false}
                />
              </div>

              {/* Tight wordmark + node strip — no dead air */}
              <div className="mt-7 flex flex-col items-center gap-3">
                <h3 className="title-3d text-3xl md:text-4xl lg:text-5xl leading-none text-center">Q&nbsp;TEAM&nbsp;SEVEN</h3>
                <div className="group flex items-center gap-3 bg-gradient-to-r from-transparent via-red-600/20 to-transparent border-y-2 border-red-500/60 px-10 py-1.5 shadow-[0_0_24px_rgba(255,0,60,0.25)]">
                   <Activity className="text-red-400 group-hover:animate-bounce" size={14} />
                   <span className="font-display text-[11px] md:text-xs font-bold uppercase tracking-[0.5em] text-red-300 group-hover:text-red-200 transition-colors">Tactical Node 07</span>
                   <span className="relative flex h-2 w-2">
                     <span className="absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75 animate-ping"></span>
                     <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
                   </span>
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT: Sheets (Cyan) */}
          <div className="space-y-10">
            <div className="laser-panel neon-border-cyan p-6 space-y-6">
              <div className="flex items-center space-x-4 border-b border-white/10 pb-4">
                <Database className="text-cyan-400" size={24} />
                <h2 className="text-xl font-black uppercase tracking-[0.1em] text-white italic">Deposit Analysis</h2>
              </div>
              <textarea 
                className="w-full h-32 bg-black/40 border border-cyan-500/20 rounded p-4 text-xs font-mono text-cyan-50 focus:border-cyan-400 outline-none transition-all" 
                placeholder="Synchronizing matrix..."
                value={depositText}
                onChange={(e) => setDepositText(e.target.value)}
              />
              <label className="group w-full flex items-center justify-center space-x-4 bg-cyan-600 text-black py-4 font-display font-bold uppercase tracking-[0.4em] cursor-pointer shadow-[0_0_20px_rgba(0,210,255,0.4)] hover:brightness-110 hover:shadow-[0_0_35px_rgba(0,210,255,0.6)] active:scale-[0.98] transition-all">
                <RefreshCw size={18} className="group-hover:rotate-180 transition-transform duration-500"/> <span>SYNC</span>
                <input type="file" className="hidden" onChange={(e) => e.target.files?.[0] && handleOcr(e.target.files[0], 'deposit')} />
              </label>
            </div>

            <div className="laser-panel neon-border-cyan p-6 space-y-6">
              <div className="flex items-center space-x-4 border-b border-white/10 pb-4">
                <Shield className="text-cyan-400" size={24} />
                <h2 className="text-xl font-black uppercase tracking-[0.1em] text-white italic">Withdrawal Recon</h2>
              </div>
              <div className="space-y-4">
                <textarea className="w-full h-20 bg-black/40 border border-cyan-500/20 rounded p-4 text-xs font-mono text-cyan-50 focus:border-cyan-400 outline-none" placeholder="Sector I Data..." value={withdrawalP1Text} onChange={(e) => setWithdrawalP1Text(e.target.value)}/>
                <textarea className="w-full h-20 bg-black/40 border border-cyan-500/20 rounded p-4 text-xs font-mono text-cyan-50 focus:border-cyan-400 outline-none" placeholder="Sector II Data..." value={withdrawalP2Text} onChange={(e) => setWithdrawalP2Text(e.target.value)}/>
                <div className="grid grid-cols-2 gap-4">
                   <label className="flex items-center justify-center space-x-2 bg-white/5 border border-cyan-500/30 text-cyan-400 font-black py-3 hover:bg-cyan-500/10 cursor-pointer transition-all uppercase tracking-widest text-[10px]">
                     <Zap size={14}/> <span>SYNC I</span>
                     <input type="file" className="hidden" onChange={(e) => e.target.files?.[0] && handleOcr(e.target.files[0], 'withdrawalP1')} />
                   </label>
                   <label className="flex items-center justify-center space-x-2 bg-white/5 border border-cyan-500/30 text-cyan-400 font-black py-3 hover:bg-cyan-500/10 cursor-pointer transition-all uppercase tracking-widest text-[10px]">
                     <Zap size={14}/> <span>SYNC II</span>
                     <input type="file" className="hidden" onChange={(e) => e.target.files?.[0] && handleOcr(e.target.files[0], 'withdrawalP2')} />
                   </label>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* BOTTOM: Late Changes */}
        <div className="laser-panel neon-border-red p-8 space-y-8 bg-red-950/10">
          <div className="flex items-center space-x-4 border-b border-red-500/20 pb-4">
            <Zap className="text-red-500" size={24} />
            <h2 className="text-2xl font-black uppercase tracking-[0.2em] text-white">Late Changes Overlay</h2>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
            <div className="space-y-4">
               <h3 className="text-xs font-black text-red-500 uppercase tracking-widest ml-2">Extra Inflow</h3>
               <textarea className="w-full h-24 bg-black/40 border border-red-500/30 rounded p-4 text-xs font-mono text-red-100 focus:border-red-500 outline-none" placeholder="Q-ID Value..." value={lateDepositText} onChange={(e) => setLateDepositText(e.target.value)}/>
            </div>
            <div className="space-y-4">
               <h3 className="text-xs font-black text-red-500 uppercase tracking-widest ml-2">Extra Outflow P1</h3>
               <textarea className="w-full h-24 bg-black/40 border border-red-500/30 rounded p-4 text-xs font-mono text-red-100 focus:border-red-500 outline-none" placeholder="Q-ID Value..." value={lateWithdrawalP1Text} onChange={(e) => setLateWithdrawalP1Text(e.target.value)}/>
            </div>
            <div className="space-y-4">
               <h3 className="text-xs font-black text-red-500 uppercase tracking-widest ml-2">Extra Outflow P2</h3>
               <textarea className="w-full h-24 bg-black/40 border border-red-500/30 rounded p-4 text-xs font-mono text-red-100 focus:border-red-500 outline-none" placeholder="Q-ID Value..." value={lateWithdrawalP2Text} onChange={(e) => setLateWithdrawalP2Text(e.target.value)}/>
            </div>
          </div>
        </div>

        {/* RECONCILIATION TABLE */}
        <div className="laser-panel neon-border-purple overflow-hidden">
          <div className="p-8 border-b border-white/10 flex items-center justify-between bg-white/[0.02]">
            <div className="flex items-center space-x-4">
              <LayoutDashboard size={28} className="text-purple-500" />
              <h2 className="text-2xl font-black uppercase tracking-[0.3em] text-white">Live Matrix Report</h2>
            </div>
            <textarea 
              className="w-1/2 h-16 bg-black/40 border border-purple-500/30 rounded p-4 text-[10px] font-mono text-purple-100 focus:border-purple-400 outline-none" 
              placeholder="Inject spreadsheet telemetry for global cross-check..."
              onChange={(e) => parseKillerText(e.target.value)}
            />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-black/80 text-white/40 uppercase tracking-[0.2em] font-black border-b border-white/10">
                  <th className="p-6">Unit Identifier</th>
                  <th className="p-6 text-center">Reported Q</th>
                  <th className="p-6 text-center text-cyan-400">Matrix Q</th>
                  <th className="p-6 text-center">Reported D</th>
                  <th className="p-6 text-center text-cyan-400">Matrix D</th>
                  <th className="p-6 text-center">Reported W</th>
                  <th className="p-6 text-center text-cyan-400">Matrix W</th>
                  <th className="p-6 text-center">System Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.03]">
                {results.map((r, i) => {
                  const isQ = r.reportedQ === r.actualQ;
                  const isD = r.reportedD === r.roundedD;
                  const isW = r.reportedW === r.roundedW;
                  const full = isQ && isD && isW;
                  return (
                    <tr key={i} className={cn("row-lift hover:bg-white/[0.04] group", !full && "bg-red-500/[0.04]")}>
                      <td className="p-5 font-mono-cyber text-white text-sm tracking-widest">{r.group}</td>
                      <td className="p-5 text-center">
                        <input className="w-16 bg-black/40 border border-white/10 rounded-sm p-2 text-center font-mono-cyber text-white focus:border-purple-500 outline-none" value={reportedData[i]?.q || ''} onChange={(e) => {
                          const next = {...reportedData}; next[i] = {...(next[i] || {q:'0',d:'0',w:'0'}), q: e.target.value}; setReportedData(next);
                        }}/>
                      </td>
                      <td className="p-5 text-center">
                        <div className="flex flex-col items-center leading-tight">
                          <span className="font-display text-xl font-black text-cyan-300 drop-shadow-[0_0_10px_rgba(0,210,255,0.6)] pulse-value">{r.actualQ}</span>
                          <span className="font-mono-cyber text-[9px] text-cyan-400/70 mt-1 tracking-widest">{r.rawWP1} ÷ 8</span>
                          {r.wp1Breakdown.length > 0 && (
                            <div className="mt-1.5 flex flex-wrap justify-center gap-x-2 gap-y-0.5 max-w-[180px]">
                              {r.wp1Breakdown.map((b, bi) => (
                                <span key={bi} className="font-mono-cyber text-[8px] text-white/50">
                                  <span className="text-purple-300/80">{b.code}</span>:<span className="text-white/70">{b.value}</span>
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="p-5 text-center">
                        <input className="w-24 bg-black/40 border border-white/10 rounded-sm p-2 text-center font-mono-cyber text-white focus:border-purple-500 outline-none" value={reportedData[i]?.d || ''} onChange={(e) => {
                          const next = {...reportedData}; next[i] = {...(next[i] || {q:'0',d:'0',w:'0'}), d: e.target.value}; setReportedData(next);
                        }}/>
                      </td>
                      <td className="p-5 text-center">
                        <div className="flex flex-col items-center leading-tight">
                          <span className="font-display text-base font-black text-cyan-300 drop-shadow-[0_0_8px_rgba(0,210,255,0.5)] pulse-value">{r.actualD.toLocaleString(undefined,{minimumFractionDigits:2})}</span>
                          <span className="font-mono-cyber text-[9px] text-white/40 mt-1">≈ {r.roundedD}</span>
                          {r.dBreakdown.length > 0 && (
                            <div className="mt-1.5 flex flex-wrap justify-center gap-x-2 gap-y-0.5 max-w-[200px]">
                              {r.dBreakdown.map((b, bi) => (
                                <span key={bi} className="font-mono-cyber text-[8px] text-white/50">
                                  <span className="text-purple-300/80">{b.code}</span>:<span className="text-white/70">{b.value}</span>
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="p-5 text-center">
                        <input className="w-24 bg-black/40 border border-white/10 rounded-sm p-2 text-center font-mono-cyber text-white focus:border-purple-500 outline-none" value={reportedData[i]?.w || ''} onChange={(e) => {
                          const next = {...reportedData}; next[i] = {...(next[i] || {q:'0',d:'0',w:'0'}), w: e.target.value}; setReportedData(next);
                        }}/>
                      </td>
                      <td className="p-5 text-center">
                        <div className="flex flex-col items-center leading-tight">
                          <span className="font-display text-base font-black text-cyan-300 drop-shadow-[0_0_8px_rgba(0,210,255,0.5)] pulse-value">{r.actualW.toLocaleString(undefined,{minimumFractionDigits:2})}</span>
                          <span className="font-mono-cyber text-[9px] text-white/40 mt-1">
                            P1:{r.rawWP1} + P2:{(r.w2Breakdown || []).reduce((a,b) => a + b.value, 0)} ≈ {r.roundedW}
                          </span>
                          {[...r.wp1Breakdown, ...r.w2Breakdown].length > 0 && (
                            <div className="mt-1.5 flex flex-wrap justify-center gap-x-2 gap-y-0.5 max-w-[200px]">
                              {r.wp1Breakdown.map((b, bi) => (
                                <span key={`p1-${bi}`} className="font-mono-cyber text-[8px] text-white/50">
                                  <span className="text-cyan-400/80">{b.code}</span>:<span className="text-white/70">{b.value}</span>
                                </span>
                              ))}
                              {r.w2Breakdown.map((b, bi) => (
                                <span key={`p2-${bi}`} className="font-mono-cyber text-[8px] text-white/40 italic">
                                  <span className="text-amber-400/70">{b.code}</span>:<span className="text-white/60">{b.value}</span>
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="p-5 text-center">
                        {full ? (
                          <div className="inline-flex items-center justify-center gap-2 px-5 py-2 border-2 border-emerald-500/60 bg-emerald-500/10 text-emerald-300 font-display font-bold uppercase tracking-widest text-[10px] shadow-[0_0_12px_rgba(16,185,129,0.35)]">
                            <CheckCircle size={14}/> <span>IDENTIFIED</span>
                          </div>
                        ) : (
                          <div className="inline-flex items-center justify-center gap-2 px-5 py-2 border-2 border-red-500/60 bg-red-500/10 text-red-300 font-display font-bold uppercase tracking-widest text-[10px] shadow-[0_0_12px_rgba(255,0,60,0.35)] animate-pulse">
                            <XCircle size={14}/> <span>{!isQ ? 'FAULTY Q' : !isD ? 'FAULTY D' : 'FAULTY W'}</span>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="bg-black/90 border-t-4 border-purple-500/40 text-white">
                  <td className="p-6 font-display font-black uppercase tracking-[0.3em] text-purple-300 text-sm">Global Total</td>
                  <td className="p-6 text-center font-display font-black text-base">{results.reduce((a,r) => a + (r.reportedQ || 0), 0)}</td>
                  <td className="p-6 text-center font-display font-black text-xl text-cyan-300 drop-shadow-[0_0_14px_rgba(0,210,255,0.7)] pulse-value bg-white/[0.02]">
                    {Math.floor(results.reduce((a,r) => a + (r.rawWP1 || 0), 0) / 8)}
                  </td>
                  <td className="p-6 text-center text-white/30">—</td>
                  <td className="p-6 text-center font-display font-black text-lg text-cyan-300 drop-shadow-[0_0_14px_rgba(0,210,255,0.7)] pulse-value bg-white/[0.02]">{results.reduce((a,r) => a + (r.actualD || 0), 0).toLocaleString(undefined,{minimumFractionDigits:2})}</td>
                  <td className="p-6 text-center text-white/30">—</td>
                  <td className="p-6 text-center font-display font-black text-lg text-cyan-300 drop-shadow-[0_0_14px_rgba(0,210,255,0.7)] pulse-value bg-white/[0.02]">{results.reduce((a,r) => a + (r.actualW || 0), 0).toLocaleString(undefined,{minimumFractionDigits:2})}</td>
                  <td className="p-6"></td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>

        <div className="flex justify-end space-x-6 pb-20 pt-10">
          <button onClick={() => setReportedData({})} className="px-10 py-4 bg-white/5 border border-white/10 rounded-sm text-xs font-black uppercase tracking-widest hover:bg-white/10 transition-all">PURGE METRICS</button>
          <button onClick={() => {
            setDepositText(''); setWithdrawalP1Text(''); setWithdrawalP2Text('');
            setLateDepositText(''); setLateWithdrawalP1Text(''); setLateWithdrawalP2Text('');
            setReportedData({});
          }} className="px-10 py-4 bg-red-600/10 border-2 border-red-600 text-red-500 rounded-sm text-xs font-black uppercase tracking-widest hover:bg-red-600 hover:text-black transition-all shadow-[0_0_30px_rgba(255,0,0,0.2)]">TERMINATE SESSION</button>
        </div>

      </div>

      {isProcessingOcr && (
        <div className="fixed inset-0 bg-black/95 backdrop-blur-3xl flex items-center justify-center z-[200]">
          <div className="relative">
            <div className="absolute -inset-10 bg-purple-500/20 rounded-full blur-[120px] animate-pulse"></div>
            <div className="relative border-2 border-purple-500/50 p-16 laser-panel bg-black flex flex-col items-center space-y-8">
              <div className="h-20 w-20 border-4 border-white/5 border-t-purple-500 rounded-full animate-spin"></div>
              <p className="text-xl font-black uppercase tracking-[0.6em] text-white animate-pulse">Decrypting Matrix Telemetry...</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

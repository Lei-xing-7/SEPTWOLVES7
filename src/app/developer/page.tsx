"use client";

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { ChevronLeft, ClipboardList, CheckCircle, AlertCircle, Terminal, Activity, Zap, Shield, LayoutDashboard } from 'lucide-react';

export default function DeveloperReport() {
  const [kDataText, setKDataText] = useState('');
  const [manualQualified, setManualQualified] = useState('');
  const [memberDataText, setMemberDataText] = useState('');

  const kResults = useMemo(() => {
    const lines = kDataText.split('\n');
    const results: { k: string; value: number }[] = [];
    let total = 0;
    lines.forEach(line => {
      const trimmed = line.trim();
      if (!trimmed) return;
      const match = trimmed.match(/(K\d+)\s+(\d+)/i);
      if (match) {
        const kCode = match[1].toUpperCase();
        const val = parseInt(match[2], 10);
        if (val > 0) results.push({ k: kCode, value: val });
        total += val;
      }
    });
    return { results, total };
  }, [kDataText]);

  const memberResults = useMemo(() => {
    const lines = memberDataText.split('\n');
    const data: Record<string, number> = {};
    lines.forEach(line => {
      const trimmed = line.trim();
      if (!trimmed) return;
      const match = trimmed.match(/K\s*(\d+)\s*[:=]?\s*(\d+)/i);
      if (match) {
        const kCode = `K${match[1]}`;
        const val = parseInt(match[2], 10);
        data[kCode] = (data[kCode] || 0) + val;
      }
    });
    const sortedKeys = Object.keys(data).sort((a, b) => {
      const numA = parseInt(a.substring(1));
      const numB = parseInt(b.substring(1));
      return numA - numB;
    });
    return sortedKeys.map(k => ({ k, value: data[k] }));
  }, [memberDataText]);

  const anomalies = useMemo(() => {
    const matrixMap: Record<string, number> = {};
    kResults.results.forEach(r => { matrixMap[r.k] = r.value; });

    const memberMap: Record<string, number> = {};
    memberResults.forEach(m => { memberMap[m.k] = m.value; });

    const allKeys = Array.from(new Set([...Object.keys(matrixMap), ...Object.keys(memberMap)]));
    const issues: { k: string; type: 'missing_report' | 'missing_matrix' | 'mismatch'; expected: number; found: number }[] = [];

    allKeys.forEach(k => {
      const matrixVal = matrixMap[k] || 0;
      const memberVal = memberMap[k] || 0;

      if (matrixVal > 0 && memberVal === 0) {
        // In spreadsheet but operator didn't report it
        issues.push({ k, type: 'missing_report', expected: 0, found: matrixVal });
      } else if (memberVal > 0 && matrixVal === 0) {
        // Operator reported it but it's not in the spreadsheet
        issues.push({ k, type: 'missing_matrix', expected: memberVal, found: 0 });
      } else if (matrixVal !== memberVal) {
        // Values don't match
        issues.push({ k, type: 'mismatch', expected: memberVal, found: matrixVal });
      }
    });

    return issues.sort((a, b) => parseInt(a.k.substring(1)) - parseInt(b.k.substring(1)));
  }, [memberResults, kResults.results]);

  const isMatch = useMemo(() => {
    const qual = parseInt(manualQualified, 10);
    if (isNaN(qual)) return null;
    return qual === kResults.total;
  }, [manualQualified, kResults.total]);

  return (
    <div className="min-h-screen p-8 widescreen relative overflow-hidden">
      {/* Background Glow Spill */}
      <div className="glow-spill w-[500px] h-[500px] bg-purple-600 top-0 left-0"></div>
      <div className="glow-spill w-[500px] h-[500px] bg-cyan-600 top-0 right-0"></div>

      <div className="max-w-[1920px] mx-auto space-y-8 relative z-10">
        
        {/* Cyberpunk Header */}
        <header className="flex items-center justify-between border-b-2 border-white/10 pb-6">
          <div className="flex items-center space-x-6">
            <Link href="/" className="h-14 w-14 border-2 border-cyan-500 rounded-lg p-2 bg-black shadow-[0_0_20px_rgba(0,210,255,0.4)] flex items-center justify-center group hover:bg-cyan-500 transition-all">
              <ChevronLeft size={32} className="text-cyan-400 group-hover:text-black transition-colors" />
            </Link>
            <div>
              <h1 className="title-3d title-3d--cyan text-4xl md:text-5xl lg:text-6xl leading-none">DEV&nbsp;INTEL</h1>
              <p className="text-[10px] text-cyan-400 font-bold uppercase tracking-[0.3em] mt-1 opacity-70 italic">Matrix Telemetry Audit</p>
            </div>
          </div>
          <div className="flex items-center space-x-6">
             <div className="px-8 py-3 bg-cyan-600/20 border-2 border-cyan-500 text-cyan-400 font-black uppercase tracking-widest rounded-sm italic cursor-default shadow-[0_0_15px_rgba(0,210,255,0.3)]">
               DEVELOPER REPORT
             </div>
             <Link href="/" className="px-8 py-3 bg-purple-600/10 border-2 border-purple-500 text-purple-400 font-black uppercase tracking-widest hover:bg-purple-500 hover:text-white transition-all duration-300 rounded-sm italic">
               MAIN DASHBOARD
             </Link>
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          
          {/* LEFT: Matrix Source Data */}
          <div className="space-y-10">
            <div className="laser-panel neon-border-cyan p-10 space-y-8">
              <div className="flex items-center space-x-4 border-b border-white/10 pb-4">
                <Terminal className="text-cyan-400" size={24} />
                <h2 className="text-2xl font-black uppercase tracking-[0.2em] text-white">Source Matrix (Spreadsheet)</h2>
              </div>
              <textarea
                className="w-full h-56 bg-black/40 border border-cyan-500/20 rounded p-6 text-[11px] font-mono text-cyan-50 focus:border-cyan-400 outline-none transition-all custom-scrollbar"
                placeholder="Synchronize K-matrix data here..."
                value={kDataText}
                onChange={(e) => setKDataText(e.target.value)}
              />
            </div>

            <div className="laser-panel neon-border-cyan p-10 space-y-8">
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div className="flex items-center space-x-4">
                  <Activity className="text-cyan-400" size={24} />
                  <h2 className="text-2xl font-black uppercase tracking-[0.2em] text-white">Extracted Telemetry</h2>
                </div>
                <div className="text-4xl font-black text-cyan-400 drop-shadow-[0_0_15px_rgba(0,210,255,0.6)] italic">{kResults.total}</div>
              </div>
              <div className="grid grid-cols-2 gap-4 max-h-[400px] overflow-y-auto pr-4 custom-scrollbar">
                {kResults.results.length > 0 ? (
                  kResults.results.map((item, idx) => (
                    <div key={idx} className="flex justify-between items-center p-4 bg-white/5 border border-white/10 group hover:border-cyan-500 transition-all italic">
                      <span className="text-xs font-black text-white/40 group-hover:text-white transition-all uppercase tracking-widest">{item.k}</span>
                      <span className="text-lg font-black text-cyan-400">{item.value}</span>
                    </div>
                  ))
                ) : (
                  <div className="col-span-2 py-10 text-center opacity-20 uppercase tracking-widest font-black text-[12px] italic">Telemetry Stream: Idle</div>
                )}
              </div>
            </div>
          </div>

          {/* RIGHT: Member Reports and Tally */}
          <div className="space-y-10">
            <div className="laser-panel neon-border-purple p-10 space-y-8">
              <div className="flex items-center space-x-4 border-b border-white/10 pb-4">
                <Zap className="text-purple-500" size={24} />
                <h2 className="text-2xl font-black uppercase tracking-[0.2em] text-white italic">Operator Field Reports</h2>
              </div>
              <textarea
                className="w-full h-56 bg-black/40 border border-purple-500/20 rounded p-6 text-[11px] font-mono text-purple-100 focus:border-purple-400 outline-none transition-all custom-scrollbar"
                placeholder="Synchronize operator intelligence..."
                value={memberDataText}
                onChange={(e) => setMemberDataText(e.target.value)}
              />
            </div>

            <div className="laser-panel neon-border-red p-10 space-y-8 bg-red-950/10">
              <div className="flex items-center space-x-4 border-b border-red-500/20 pb-4">
                <Shield className="text-red-500" size={24} />
                <h2 className="text-2xl font-black uppercase tracking-[0.2em] text-white">Cross-Reference Audit</h2>
              </div>
              
              <div className="space-y-6">
                {anomalies.length > 0 ? (
                  anomalies.map((issue, idx) => (
                    <div key={idx} className="p-6 laser-panel border-red-500 border bg-red-600/10 text-red-400 flex items-center justify-between shadow-[0_0_20px_rgba(255,0,0,0.2)]">
                      <div className="flex items-center space-x-4">
                        <AlertCircle size={24} className="animate-pulse" />
                        <div>
                          <p className="text-lg font-black uppercase tracking-widest italic">{issue.k} ANOMALY</p>
                          <p className="text-[10px] opacity-60 uppercase font-black tracking-[0.3em] italic">
                            {issue.type === 'missing_report' ? 'Report Omission' : issue.type === 'missing_matrix' ? 'Matrix Deficiency' : 'Value Conflict'}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-[10px] uppercase font-black opacity-40">Matrix: {issue.found}</p>
                        <p className="text-xl font-black tracking-widest uppercase italic">Report: {issue.expected}</p>
                      </div>
                    </div>
                  ))
                ) : memberResults.length > 0 ? (
                  <div className="p-8 laser-panel border-emerald-500 border bg-emerald-600/10 text-emerald-400 flex items-center space-x-6 shadow-[0_0_20px_rgba(0,255,100,0.2)]">
                    <CheckCircle size={32} />
                    <div>
                      <p className="text-xl font-black uppercase tracking-[0.2em] italic">Tele-Audit Successful</p>
                      <p className="text-xs opacity-60 uppercase font-black tracking-widest italic">All matrix nodes verified against field reports</p>
                    </div>
                  </div>
                ) : (
                  <div className="py-10 text-center opacity-20 uppercase tracking-widest font-black text-[12px] italic italic">Audit pending operator telemetry</div>
                )}

                {/* Final Verification Overlay */}
                <div className="laser-panel neon-border-purple p-10 space-y-8 bg-black/60 mt-10">
                  <div className="flex items-center space-x-4 border-b border-white/10 pb-4">
                    <LayoutDashboard className="text-purple-500" size={24} />
                    <h2 className="text-2xl font-black uppercase tracking-[0.2em] text-white italic">Final Reconciliation</h2>
                  </div>
                  <div className="space-y-8">
                    <input
                      type="number"
                      className="w-full bg-black/60 border border-white/10 rounded p-6 text-2xl font-black focus:border-purple-500 text-white placeholder-white/10 outline-none transition-all italic tracking-tighter"
                      placeholder="Target Matrix Value..."
                      value={manualQualified}
                      onChange={(e) => setManualQualified(e.target.value)}
                    />
                    {isMatch !== null && (
                      <div className={`p-8 laser-panel border-2 ${isMatch ? 'border-emerald-500 bg-emerald-600/10 text-emerald-400 shadow-[0_0_30px_rgba(0,255,100,0.2)]' : 'border-red-500 bg-red-600/10 text-red-400 shadow-[0_0_30px_rgba(255,0,0,0.2)]'} transition-all`}>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-6">
                            {isMatch ? <CheckCircle size={32} /> : <AlertCircle size={32} />}
                            <span className="text-2xl font-black uppercase tracking-[0.4em] italic">{isMatch ? 'IDENTIFIED' : 'CONFLICT'}</span>
                          </div>
                          <div className="text-right">
                             <p className="text-[10px] uppercase font-black opacity-40 italic tracking-widest">System Delta</p>
                             <p className="text-3xl font-black tracking-tighter">{isMatch ? '0.00' : Math.abs(kResults.total - parseInt(manualQualified || '0', 10))}</p>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

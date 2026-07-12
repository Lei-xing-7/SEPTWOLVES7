"use client";

import React, { useEffect, useState } from 'react';
import { Wifi, WifiOff, Download, RefreshCw, X, MonitorSmartphone } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export default function NetworkHud() {
  const [online, setOnline] = useState<boolean>(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [updateReady, setUpdateReady] = useState(false);
  const [swController, setSwController] = useState<ServiceWorker | null>(null);
  const [dismissedInstall, setDismissedInstall] = useState(false);

  useEffect(() => {
    const onOn = () => setOnline(true);
    const onOff = () => setOnline(false);
    window.addEventListener('online', onOn);
    window.addEventListener('offline', onOff);

    const onBIP = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', onBIP);

    const onInstalled = () => {
      setInstalled(true);
      setDeferredPrompt(null);
    };
    window.addEventListener('appinstalled', onInstalled);

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.ready.then((reg) => {
        setSwController(navigator.serviceWorker.controller);
        reg.addEventListener('updatefound', () => {
          const newWorker = reg.installing;
          if (!newWorker) return;
          newWorker.addEventListener('statechange', () => {
            if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
              setUpdateReady(true);
            }
          });
        });
      });

      navigator.serviceWorker.addEventListener('controllerchange', () => {
        setUpdateReady(false);
        setSwController(navigator.serviceWorker.controller);
      });
    }

    return () => {
      window.removeEventListener('online', onOn);
      window.removeEventListener('offline', onOff);
      window.removeEventListener('beforeinstallprompt', onBIP);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice.outcome === 'accepted') setInstalled(true);
    setDeferredPrompt(null);
  };

  const handleUpdate = () => {
    if (swController) {
      swController.postMessage('SKIP_WAITING');
    }
    // Fallback: reload after a short delay
    setTimeout(() => window.location.reload(), 400);
  };

  const showInstall = !installed && !dismissedInstall && !!deferredPrompt;

  return (
    <div className="fixed bottom-5 right-5 z-[120] flex flex-col items-end gap-3 pointer-events-none">
      {/* Connection pill — always visible */}
      <div
        className={`pointer-events-auto flex items-center gap-3 px-4 py-2.5 rounded-sm border-2 backdrop-blur-md font-mono-cyber text-[10px] uppercase tracking-[0.25em] transition-all duration-500 ${
          online
            ? 'border-emerald-500/60 bg-black/70 text-emerald-300 shadow-[0_0_20px_rgba(16,185,129,0.25)]'
            : 'border-red-500/70 bg-black/80 text-red-300 shadow-[0_0_24px_rgba(255,0,60,0.4)] animate-pulse'
        }`}
        title={online ? 'Live connection to node' : 'Offline — running from local cache'}
      >
        {online ? <Wifi size={14} className="drop-shadow-[0_0_6px_rgba(16,185,129,0.8)]" /> : <WifiOff size={14} className="drop-shadow-[0_0_6px_rgba(255,0,60,0.8)]" />}
        <span className="font-bold">{online ? 'Online' : 'Offline · Cached'}</span>
        <span className="relative flex h-2 w-2">
          <span className={`absolute inline-flex h-full w-full rounded-full opacity-75 animate-ping ${online ? 'bg-emerald-400' : 'bg-red-400'}`}></span>
          <span className={`relative inline-flex rounded-full h-2 w-2 ${online ? 'bg-emerald-500' : 'bg-red-500'}`}></span>
        </span>
      </div>

      {/* Install App card */}
      {showInstall && (
        <div className="pointer-events-auto group relative w-[280px] border-2 border-cyan-500/60 bg-black/80 backdrop-blur-md rounded-sm shadow-[0_0_30px_rgba(0,210,255,0.3)] overflow-hidden animate-[slideIn_0.5s_ease-out]">
          <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-cyan-400 to-transparent"></div>
          <div className="p-4 space-y-3">
            <div className="flex items-start gap-3">
              <div className="p-2 border border-cyan-500/40 bg-cyan-500/10 rounded-sm">
                <MonitorSmartphone size={18} className="text-cyan-300" />
              </div>
              <div className="flex-1">
                <p className="font-display text-xs font-bold uppercase tracking-[0.2em] text-cyan-200">Install App</p>
                <p className="font-mono-cyber text-[10px] text-white/60 mt-1 leading-relaxed">Run Q TEAM SEVEN as a standalone app — works online and offline.</p>
              </div>
              <button
                onClick={() => setDismissedInstall(true)}
                className="text-white/40 hover:text-white transition-colors"
                aria-label="Dismiss"
              >
                <X size={14} />
              </button>
            </div>
            <button
              onClick={handleInstall}
              className="w-full flex items-center justify-center gap-2 bg-cyan-500 hover:bg-cyan-400 text-black font-display font-bold uppercase tracking-[0.3em] text-[11px] py-2.5 rounded-sm transition-all hover:shadow-[0_0_20px_rgba(0,210,255,0.6)] active:scale-[0.98]"
            >
              <Download size={14} strokeWidth={2.5} /> Install Now
            </button>
          </div>
        </div>
      )}

      {/* Update available toast */}
      {updateReady && (
        <div className="pointer-events-auto group relative w-[280px] border-2 border-amber-500/60 bg-black/85 backdrop-blur-md rounded-sm shadow-[0_0_30px_rgba(245,158,11,0.3)] overflow-hidden animate-[slideIn_0.5s_ease-out]">
          <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-amber-400 to-transparent animate-pulse"></div>
          <div className="p-4 space-y-3">
            <div className="flex items-start gap-3">
              <div className="p-2 border border-amber-500/40 bg-amber-500/10 rounded-sm">
                <RefreshCw size={18} className="text-amber-300 animate-spin-slow" />
              </div>
              <div className="flex-1">
                <p className="font-display text-xs font-bold uppercase tracking-[0.2em] text-amber-200">Update Ready</p>
                <p className="font-mono-cyber text-[10px] text-white/60 mt-1 leading-relaxed">A newer build of the dashboard is waiting. Reload to deploy.</p>
              </div>
            </div>
            <button
              onClick={handleUpdate}
              className="w-full flex items-center justify-center gap-2 bg-amber-500 hover:bg-amber-400 text-black font-display font-bold uppercase tracking-[0.3em] text-[11px] py-2.5 rounded-sm transition-all hover:shadow-[0_0_20px_rgba(245,158,11,0.6)] active:scale-[0.98]"
            >
              <RefreshCw size={14} strokeWidth={2.5} /> Reload Now
            </button>
          </div>
        </div>
      )}

      <style jsx>{`
        @keyframes slideIn {
          from { opacity: 0; transform: translateX(24px); }
          to   { opacity: 1; transform: translateX(0); }
        }
        @keyframes spin-slow {
          to { transform: rotate(360deg); }
        }
        .animate-spin-slow { animation: spin-slow 2.4s linear infinite; }
      `}</style>
    </div>
  );
}

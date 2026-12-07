"use client";

import React from "react";
import {
  CheckCircle2,
  Coins,
  CreditCard,
  Radio,
  ShieldAlert,
  Wifi,
  WifiOff,
} from "lucide-react";
import { DAILY_EARNING_CAP } from "@/lib/constants";
import type { WebNfcEnvironmentStatus } from "@/lib/nfc";

export type ConnectionState =
  | "connected"
  | "connecting"
  | "unconfigured"
  | "error";

interface TopStatusBannerProps {
  connectionState: ConnectionState;
  connectionError: string | null;
  nfcEnv: WebNfcEnvironmentStatus;
  activeCardId: string;
  householdName: string;
  points: number;
  dailyEarnedToday: number;
  cardExists: boolean;
}

export function TopStatusBanner({
  connectionState,
  connectionError,
  nfcEnv,
  activeCardId,
  householdName,
  points,
  dailyEarnedToday,
  cardExists,
}: TopStatusBannerProps) {
  const dailyRemaining = Math.max(0, DAILY_EARNING_CAP - dailyEarnedToday);

  return (
    <header className="bg-slate-950 text-white border-b border-slate-800 sticky top-0 z-30 shadow-md pt-[env(safe-area-inset-top)]">
      <div className="max-w-lg mx-auto px-3 sm:px-4 pt-2.5 pb-3 space-y-2.5">
        {/* Top Row: Brand & Live Connectivity Badges */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <div className="h-8 w-8 rounded-lg bg-emerald-500 text-slate-950 flex items-center justify-center font-black text-sm shrink-0">
              <Radio className="w-4 h-4 stroke-[2.5]" />
            </div>
            <div className="min-w-0">
              <h1 className="text-sm font-bold tracking-tight text-white truncate">
                EcoLoop NFC Rewards
              </h1>
              <p className="text-[11px] text-slate-400 truncate">
                NTAG424 DNA · us-central1
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {connectionState === "connected" && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 px-2 py-0.5 text-[11px] font-semibold text-emerald-300">
                <Wifi className="w-3 h-3" />
                Live
              </span>
            )}
            {connectionState === "connecting" && (
              <span className="inline-flex items-center gap-1 rounded-full bg-sky-500/20 border border-sky-400/40 px-2 py-0.5 text-[11px] font-semibold text-sky-300">
                <Wifi className="w-3 h-3 animate-pulse" />
                Syncing
              </span>
            )}
            {(connectionState === "unconfigured" || connectionState === "error") && (
              <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/20 border border-rose-400/40 px-2 py-0.5 text-[11px] font-semibold text-rose-300">
                <WifiOff className="w-3 h-3" />
                {connectionState === "unconfigured" ? "No Config" : "Offline"}
              </span>
            )}

            {nfcEnv.supported ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-400/30 px-2 py-0.5 text-[11px] font-medium text-emerald-200">
                <CheckCircle2 className="w-3 h-3" />
                NFC
              </span>
            ) : (
              <span
                className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 border border-amber-400/40 px-2 py-0.5 text-[11px] font-medium text-amber-200"
                title={nfcEnv.reason ?? undefined}
              >
                <ShieldAlert className="w-3 h-3" />
                {nfcEnv.isSecureContext ? "Sim Mode" : "Need HTTPS"}
              </span>
            )}
          </div>
        </div>

        {/* Active Card & Balance Card */}
        <div className="rounded-xl bg-slate-900 border border-slate-800 px-3 py-2.5 flex flex-col min-[360px]:flex-row min-[360px]:items-center justify-between gap-2.5">
          <div className="min-w-0 flex-1 space-y-0.5">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400 min-w-0">
              <CreditCard className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span className="truncate font-semibold text-slate-200">
                {householdName}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 min-w-0">
              <code className="text-[11px] sm:text-xs font-mono text-emerald-300 tracking-wide break-all">
                {activeCardId}
              </code>
              {!cardExists && connectionState === "connected" && (
                <span className="text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700 shrink-0">
                  New Card
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-400">
              Daily cap left:{" "}
              <span className="font-semibold text-slate-200">
                {dailyRemaining}/{DAILY_EARNING_CAP} pts
              </span>
            </p>
          </div>

          <div className="flex min-[360px]:flex-col items-center min-[360px]:items-end justify-between shrink-0 bg-emerald-500/15 border border-emerald-400/30 rounded-lg px-3 py-1.5">
            <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
              <Coins className="w-3 h-3" />
              Balance
            </div>
            <div className="text-xl sm:text-2xl font-black tabular-nums leading-tight text-white">
              {points}
              <span className="text-xs font-bold text-emerald-300 ml-1">pts</span>
            </div>
          </div>
        </div>

        {connectionError && (
          <div className="rounded-lg bg-rose-950/90 border border-rose-500/50 px-3 py-2 text-xs text-rose-100 break-words">
            {connectionError}
          </div>
        )}
      </div>
    </header>
  );
}

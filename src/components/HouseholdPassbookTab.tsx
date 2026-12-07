"use client";

import React from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Clock,
  CreditCard,
  Loader2,
  Nfc,
  RotateCcw,
  ShieldAlert,
  Wallet,
} from "lucide-react";
import { DAILY_EARNING_CAP, DEFAULT_TEST_CARD_UID } from "@/lib/constants";
import type { ScanRequest, TransactionDocument } from "@/types/recycling";

interface HouseholdPassbookTabProps {
  activeCardId: string;
  householdName: string;
  points: number;
  dailyEarnedToday: number;
  cardExists: boolean;
  transactions: TransactionDocument[];
  transactionsLoading: boolean;
  isConfigured: boolean;
  isClearingLimit: boolean;
  onScanCardToView: (request: ScanRequest) => void;
  onSelectDefaultCard: () => void;
  onClearDailyLimit: () => void;
}

function formatTransactionTimestamp(tx: TransactionDocument): string {
  if (!tx.timestamp) return "Just now";
  const date = tx.timestamp.toDate();
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function HouseholdPassbookTab({
  activeCardId,
  householdName,
  points,
  dailyEarnedToday,
  cardExists,
  transactions,
  transactionsLoading,
  isConfigured,
  isClearingLimit,
  onScanCardToView,
  onSelectDefaultCard,
  onClearDailyLimit,
}: HouseholdPassbookTabProps) {
  const dailyRemaining = Math.max(0, DAILY_EARNING_CAP - dailyEarnedToday);
  const capPercentUsed = Math.min(100, (dailyEarnedToday / DAILY_EARNING_CAP) * 100);
  const canClearLimit =
    isConfigured && cardExists && dailyEarnedToday > 0 && !isClearingLimit;

  return (
    <section className="space-y-4">
      {/* Digital Passbook Summary Card */}
      <div className="bg-slate-950 text-white rounded-2xl p-4 sm:p-5 shadow-md border border-slate-800 space-y-4">
        <div className="flex flex-col min-[360px]:flex-row items-start justify-between gap-3">
          <div className="space-y-1 min-w-0 w-full min-[360px]:w-auto">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-400">
              <Wallet className="w-3.5 h-3.5" />
              Household Passbook
            </span>
            <h2 className="text-lg font-extrabold text-white truncate">
              {householdName}
            </h2>
            <div className="flex items-center gap-2 flex-wrap">
              <code className="text-xs font-mono bg-slate-900 border border-slate-700 px-2 py-0.5 rounded text-emerald-300 break-all">
                {activeCardId}
              </code>
              {!cardExists && isConfigured && (
                <span className="text-[11px] text-amber-300 font-medium">
                  Auto-initializes on first scan
                </span>
              )}
            </div>
          </div>

          <div className="flex min-[360px]:flex-col items-baseline min-[360px]:items-end justify-between w-full min-[360px]:w-auto shrink-0 border-t border-slate-800 min-[360px]:border-t-0 pt-2 min-[360px]:pt-0">
            <p className="text-[11px] uppercase tracking-wider text-slate-400 font-bold">
              Available
            </p>
            <p className="text-2xl sm:text-3xl font-black tabular-nums text-white">
              {points}
              <span className="text-sm font-bold text-emerald-400 ml-1">pts</span>
            </p>
          </div>
        </div>

        {/* Daily Cap Meter */}
        <div className="rounded-xl bg-slate-900 border border-slate-800 p-3 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-300 font-medium">Daily Cap Remaining</span>
            <span className="font-extrabold text-white tabular-nums">
              {dailyRemaining} / {DAILY_EARNING_CAP} pts
            </span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-slate-800 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${
                dailyRemaining === 0 ? "bg-rose-500" : "bg-emerald-500"
              }`}
              style={{ width: `${capPercentUsed}%` }}
            />
          </div>
          <p className="text-[11px] text-slate-400">
            Earned today: {dailyEarnedToday} pts · Max {DAILY_EARNING_CAP} pts/day per
            NTAG424 DNA card
          </p>
        </div>

        {/* Card Switch Actions */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={!isConfigured}
            onClick={() =>
              onScanCardToView({
                mode: "LOOKUP",
                label: "Passbook Lookup",
                points: 0,
              })
            }
            className="flex-1 min-h-[46px] rounded-xl bg-emerald-500 text-slate-950 font-extrabold text-sm px-4 flex items-center justify-center gap-2 hover:bg-emerald-400 active:scale-[0.99] transition disabled:opacity-50"
          >
            <Nfc className="w-4 h-4" />
            <span>Scan Card</span>
          </button>

          {activeCardId !== DEFAULT_TEST_CARD_UID && (
            <button
              type="button"
              onClick={onSelectDefaultCard}
              className="min-h-[46px] rounded-xl bg-slate-800 border border-slate-700 text-slate-200 font-bold text-xs px-3 flex items-center gap-1.5 hover:bg-slate-700 transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              #001
            </button>
          )}
        </div>
      </div>

      {/* Admin Testing Option: Clear Daily Limit */}
      <div className="rounded-2xl border border-amber-300 bg-amber-50/90 p-3.5 sm:p-4 space-y-2.5 shadow-xs">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0" />
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-amber-950 truncate">
              Admin Controls
            </h3>
          </div>
          <span className="shrink-0 rounded-full bg-amber-200/80 border border-amber-400 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-950">
            Only for Testing
          </span>
        </div>

        <p className="text-xs text-amber-900 leading-relaxed">
          Reset today&apos;s earned counter ({dailyEarnedToday}/{DAILY_EARNING_CAP} pts
          used) back to <span className="font-bold">0 pts</span> for{" "}
          <code className="font-mono font-semibold">{activeCardId}</code> without
          changing the point balance.
        </p>

        <button
          type="button"
          disabled={!canClearLimit}
          onClick={onClearDailyLimit}
          className="w-full min-h-[44px] rounded-xl bg-amber-600 text-white font-extrabold text-xs sm:text-sm px-4 flex items-center justify-center gap-2 hover:bg-amber-700 active:scale-[0.99] transition disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isClearingLimit ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Clearing Daily Limit...</span>
            </>
          ) : (
            <>
              <RotateCcw className="w-4 h-4" />
              <span>
                {dailyEarnedToday === 0
                  ? "Daily Limit Already Cleared (0 used)"
                  : `Clear Daily Limit (${dailyEarnedToday} pts → 0)`}
              </span>
            </>
          )}
        </button>
      </div>

      {/* Real-time Transaction Ledger */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-4 py-3.5 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-slate-700" />
            <h3 className="text-sm font-extrabold text-slate-950">
              Live Passbook History
            </h3>
          </div>
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            onSnapshot
          </span>
        </div>

        {transactionsLoading ? (
          <div className="p-6 text-center text-xs text-slate-500">
            Listening for Firestore updates...
          </div>
        ) : transactions.length === 0 ? (
          <div className="p-6 text-center space-y-1.5">
            <p className="text-sm font-bold text-slate-800">
              No transactions yet for {activeCardId}
            </p>
            <p className="text-xs text-slate-500">
              Credit waste points in the Waste Collector tab to see real-time entries
              appear here.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {transactions.map((tx) => {
              const isCredit = tx.type === "CREDIT";
              const signedDelta =
                tx.pointsDelta > 0 ? `+${tx.pointsDelta}` : `${tx.pointsDelta}`;
              return (
                <li
                  key={tx.id}
                  className="px-4 py-3 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                        isCredit
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {isCredit ? (
                        <ArrowDownLeft className="w-4 h-4" />
                      ) : (
                        <ArrowUpRight className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-950 truncate">
                        {tx.categoryOrItem}
                      </p>
                      <p className="text-[11px] text-slate-500 flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        <span>{formatTransactionTimestamp(tx)}</span>
                        <span>·</span>
                        <span className="font-semibold">{tx.type}</span>
                      </p>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 text-sm font-black tabular-nums ${
                      isCredit ? "text-emerald-700" : "text-amber-800"
                    }`}
                  >
                    {signedDelta} pts
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}

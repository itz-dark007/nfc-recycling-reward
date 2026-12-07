"use client";

import React from "react";
import {
  AlertTriangle,
  Loader2,
  Nfc,
  RefreshCw,
  Smartphone,
  X,
} from "lucide-react";
import { DEFAULT_TEST_CARD_UID } from "@/lib/constants";
import type { WebNfcEnvironmentStatus } from "@/lib/nfc";
import type { ScanRequest } from "@/types/recycling";

interface NfcScanModalProps {
  request: ScanRequest | null;
  nfcEnv: WebNfcEnvironmentStatus;
  isListening: boolean;
  isProcessing: boolean;
  errorMessage: string | null;
  onSimulateTap: (uid: string) => void;
  onRetryNfc: () => void;
  onClose: () => void;
}

export function NfcScanModal({
  request,
  nfcEnv,
  isListening,
  isProcessing,
  errorMessage,
  onSimulateTap,
  onRetryNfc,
  onClose,
}: NfcScanModalProps) {
  if (!request) return null;

  const isCredit = request.mode === "CREDIT";
  const isRedeem = request.mode === "REDEEM";

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/75 p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="nfc-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isProcessing) {
          onClose();
        }
      }}
    >
      <div className="w-full sm:max-w-md max-h-[92dvh] flex flex-col bg-white text-slate-950 rounded-t-3xl sm:rounded-2xl shadow-2xl border-t sm:border border-slate-200 overflow-hidden">
        {/* Modal Header */}
        <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3.5 sm:py-4 border-b border-slate-200 bg-slate-50 shrink-0">
          <div className="min-w-0">
            <span
              className={`inline-block text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full mb-1 ${
                isCredit
                  ? "bg-emerald-100 text-emerald-900"
                  : isRedeem
                    ? "bg-amber-100 text-amber-900"
                    : "bg-sky-100 text-sky-900"
              }`}
            >
              {isCredit
                ? "Waste Collector · Credit"
                : isRedeem
                  ? "Ration Shop · Redeem"
                  : "Passbook · Identify Card"}
            </span>
            <h2
              id="nfc-modal-title"
              className="text-base sm:text-lg font-extrabold text-slate-950 break-words"
            >
              {request.mode === "LOOKUP"
                ? "Tap Household NFC Card"
                : `${request.label} (${isCredit ? "+" : "-"}${request.points} pts)`}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isProcessing}
            aria-label="Close scan modal"
            className="h-10 w-10 shrink-0 rounded-full flex items-center justify-center bg-slate-200 text-slate-700 hover:bg-slate-300 active:scale-95 transition disabled:opacity-50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Modal Body */}
        <div className="p-4 sm:p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] space-y-4 overflow-y-auto overscroll-contain">
          {/* NFC Radar Visual */}
          <div className="flex flex-col items-center text-center py-2">
            <div className="relative flex items-center justify-center w-20 h-20 sm:w-24 sm:h-24">
              {isListening && !isProcessing && (
                <span className="absolute inset-0 rounded-full bg-emerald-400/25 animate-ping" />
              )}
              <div
                className={`relative w-16 h-16 sm:w-20 sm:h-20 rounded-full flex items-center justify-center border-2 shadow-inner ${
                  isProcessing
                    ? "bg-sky-50 border-sky-500 text-sky-700"
                    : isListening
                      ? "bg-emerald-50 border-emerald-600 text-emerald-700"
                      : "bg-slate-100 border-slate-300 text-slate-600"
                }`}
              >
                {isProcessing ? (
                  <Loader2 className="w-8 h-8 sm:w-9 sm:h-9 animate-spin" />
                ) : (
                  <Nfc className="w-8 h-8 sm:w-9 sm:h-9" />
                )}
              </div>
            </div>

            <p className="mt-2.5 text-sm sm:text-base font-bold text-slate-900">
              {isProcessing
                ? "Updating Firestore ledger..."
                : isListening
                  ? "Ready — Hold NTAG424 DNA card to back of phone"
                  : nfcEnv.supported
                    ? "NFC Scanner Paused"
                    : "Web NFC Hardware Unavailable"}
            </p>
            <p className="mt-1 text-xs text-slate-600 max-w-xs">
              {isProcessing
                ? "Running atomic transaction in Firestore (us-central1)."
                : "Read-only UID scan (no data is written to the NXP NTAG424 DNA card)."}
            </p>
          </div>

          {/* Environment or Scan Error Alert */}
          {(errorMessage || !nfcEnv.supported) && (
            <div className="rounded-xl border-2 border-amber-400 bg-amber-50 p-3 flex items-start gap-2.5 text-left">
              <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
              <div className="text-xs text-amber-950 space-y-1 min-w-0">
                <p className="font-bold">
                  {!nfcEnv.isSecureContext
                    ? "HTTPS Required for Web NFC"
                    : !nfcEnv.supported
                      ? "Web NFC Not Supported on This Browser"
                      : "NFC Scan Notice"}
                </p>
                <p className="leading-relaxed break-words">
                  {errorMessage || nfcEnv.reason}
                </p>
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="space-y-2.5">
            {nfcEnv.supported && !isListening && !isProcessing && (
              <button
                type="button"
                onClick={onRetryNfc}
                className="w-full min-h-[48px] rounded-xl bg-slate-900 text-white font-bold text-sm flex items-center justify-center gap-2 hover:bg-slate-800 active:scale-[0.99] transition"
              >
                <RefreshCw className="w-4 h-4 shrink-0" />
                <span>Start / Retry NFC Scan</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onSimulateTap(DEFAULT_TEST_CARD_UID)}
              disabled={isProcessing}
              className="w-full min-h-[52px] rounded-xl bg-emerald-600 text-white font-bold text-xs sm:text-sm px-3 flex items-center justify-center gap-2 shadow-sm hover:bg-emerald-700 active:scale-[0.99] transition disabled:opacity-50"
            >
              <Smartphone className="w-4 h-4 shrink-0" />
              <span className="truncate">
                Simulate Tap ({DEFAULT_TEST_CARD_UID})
              </span>
            </button>

            <button
              type="button"
              onClick={onClose}
              disabled={isProcessing}
              className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white text-slate-700 font-semibold text-sm hover:bg-slate-50 transition disabled:opacity-50"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

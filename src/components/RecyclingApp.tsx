"use client";

import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  AlertOctagon,
  BookOpen,
  CheckCircle2,
  Recycle,
  Settings2,
  ShoppingBag,
  X,
} from "lucide-react";
import { HouseholdPassbookTab } from "@/components/HouseholdPassbookTab";
import { NfcScanModal } from "@/components/NfcScanModal";
import { RationShopTab } from "@/components/RationShopTab";
import {
  TopStatusBanner,
  type ConnectionState,
} from "@/components/TopStatusBanner";
import { WasteCollectorTab } from "@/components/WasteCollectorTab";
import {
  DEFAULT_HOUSEHOLD_NAME,
  DEFAULT_TEST_CARD_UID,
  getLocalDateString,
} from "@/lib/constants";
import { isFirebaseConfigured, missingFirebaseKeys } from "@/lib/firebase";
import {
  clearDailyLimit,
  creditCardPoints,
  DailyCapExceededError,
  ensureCardInitialized,
  getDefaultHouseholdName,
  getEffectiveDailyEarned,
  InsufficientBalanceError,
  redeemCardPoints,
  subscribeToCard,
  subscribeToTransactions,
} from "@/lib/firestore-service";
import {
  checkWebNfcEnvironment,
  formatWebNfcError,
  normalizeSerialNumber,
  type WebNfcEnvironmentStatus,
} from "@/lib/nfc";
import type {
  ActiveTab,
  CardDocument,
  OperationFeedback,
  ScanRequest,
  TransactionDocument,
} from "@/types/recycling";

const SERVER_NFC_ENV: WebNfcEnvironmentStatus = {
  supported: false,
  isSecureContext: true,
  reason: null,
};

let cachedClientNfcEnv: WebNfcEnvironmentStatus | null = null;

function getClientNfcEnvSnapshot(): WebNfcEnvironmentStatus {
  if (!cachedClientNfcEnv) {
    cachedClientNfcEnv = checkWebNfcEnvironment();
  }
  return cachedClientNfcEnv;
}

function getServerNfcEnvSnapshot(): WebNfcEnvironmentStatus {
  return SERVER_NFC_ENV;
}

function subscribeNoop(): () => void {
  return () => {};
}

function getClientTodaySnapshot(): string {
  return getLocalDateString();
}

function getServerTodaySnapshot(): string {
  return "";
}

interface CardSnapshotState {
  cardId: string;
  card: CardDocument | null;
  error: string | null;
}

interface TxSnapshotState {
  cardId: string;
  items: TransactionDocument[];
  error: string | null;
}

const FIRESTORE_OP_TIMEOUT_MS = 15000;

function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = window.setTimeout(() => {
      reject(
        new Error(
          "Firestore request timed out. Check your internet connection and Firebase project configuration."
        )
      );
    }, timeoutMs);

    promise.then(
      (value) => {
        window.clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        window.clearTimeout(timer);
        reject(err);
      }
    );
  });
}

export function RecyclingApp() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("collector");
  const [activeCardId, setActiveCardId] = useState<string>(DEFAULT_TEST_CARD_UID);

  const [cardSnapshot, setCardSnapshot] = useState<CardSnapshotState | null>(null);
  const [txSnapshot, setTxSnapshot] = useState<TxSnapshotState | null>(null);

  const nfcEnv = useSyncExternalStore(
    subscribeNoop,
    getClientNfcEnvSnapshot,
    getServerNfcEnvSnapshot
  );
  const today = useSyncExternalStore(
    subscribeNoop,
    getClientTodaySnapshot,
    getServerTodaySnapshot
  );

  const [scanRequest, setScanRequest] = useState<ScanRequest | null>(null);
  const [isListening, setIsListening] = useState<boolean>(false);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [isClearingLimit, setIsClearingLimit] = useState<boolean>(false);
  const [nfcModalError, setNfcModalError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<OperationFeedback | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  // Real-time Firestore listener for the active card document & its transactions
  useEffect(() => {
    if (!isFirebaseConfigured) {
      return;
    }

    const unsubCard = subscribeToCard(
      activeCardId,
      (card) => {
        setCardSnapshot({ cardId: activeCardId, card, error: null });
      },
      (error) => {
        setCardSnapshot({
          cardId: activeCardId,
          card: null,
          error: `Firestore card listener error: ${error.message}`,
        });
      }
    );

    const unsubTx = subscribeToTransactions(
      activeCardId,
      (txList) => {
        setTxSnapshot({ cardId: activeCardId, items: txList, error: null });
      },
      (error) => {
        setTxSnapshot({
          cardId: activeCardId,
          items: [],
          error: `Firestore history listener error: ${error.message}`,
        });
      }
    );

    return () => {
      unsubCard();
      unsubTx();
    };
  }, [activeCardId]);

  const stopNfcListener = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsListening(false);
  }, []);

  const executeCardOperation = useCallback(
    async (rawUid: string, request: ScanRequest) => {
      setIsProcessing(true);
      setNfcModalError(null);

      try {
        if (request.mode === "CREDIT") {
          const result = await withTimeout(
            creditCardPoints({
              rawSerialNumber: rawUid,
              categoryOrItem: request.label,
              points: request.points,
            }),
            FIRESTORE_OP_TIMEOUT_MS
          );
          setActiveCardId(result.cardId);
          setScanRequest(null);
          setFeedback({
            kind: "success",
            title: `Credited +${request.points} pts`,
            message: `${request.label} logged for ${result.householdName}. New balance: ${result.newBalance} pts (${result.dailyRemaining} pts daily cap left).`,
            cardId: result.cardId,
          });
        } else if (request.mode === "REDEEM") {
          const result = await withTimeout(
            redeemCardPoints({
              rawSerialNumber: rawUid,
              categoryOrItem: request.label,
              cost: request.points,
            }),
            FIRESTORE_OP_TIMEOUT_MS
          );
          setActiveCardId(result.cardId);
          setScanRequest(null);
          setFeedback({
            kind: "success",
            title: `Redeemed -${request.points} pts`,
            message: `${request.label} dispensed for ${result.householdName}. Remaining balance: ${result.newBalance} pts.`,
            cardId: result.cardId,
          });
        } else {
          const result = await withTimeout(
            ensureCardInitialized(rawUid),
            FIRESTORE_OP_TIMEOUT_MS
          );
          setActiveCardId(result.cardId);
          setScanRequest(null);
          setFeedback({
            kind: "success",
            title: result.created ? "Card Initialized" : "Passbook Loaded",
            message: `Showing live passbook for ${result.card.householdName} (${result.cardId}).`,
            cardId: result.cardId,
          });
        }
      } catch (error) {
        if (error instanceof InsufficientBalanceError) {
          setActiveCardId(error.cardId);
          setScanRequest(null);
          setFeedback({
            kind: "error",
            title: "Insufficient Point Balance",
            message: `Blocked redemption for ${request.label}: card has ${error.availablePoints} pts, but needs ${error.requiredPoints} pts.`,
            cardId: error.cardId,
          });
        } else if (error instanceof DailyCapExceededError) {
          setScanRequest(null);
          setFeedback({
            kind: "warning",
            title: "Daily Earning Cap Reached",
            message: error.message,
            cardId: normalizeSerialNumber(rawUid),
          });
        } else {
          const msg =
            error instanceof Error
              ? error.message
              : "Failed to complete Firestore transaction.";
          setNfcModalError(msg);
        }
      } finally {
        setIsProcessing(false);
      }
    },
    []
  );

  /**
   * Must be invoked directly inside a user click handler so Chrome on Android
   * grants the Web NFC user-gesture requirement.
   */
  const startScanFromUserGesture = (request: ScanRequest) => {
    stopNfcListener();
    setFeedback(null);
    setNfcModalError(null);
    setIsProcessing(false);
    setScanRequest(request);

    const env = checkWebNfcEnvironment();
    cachedClientNfcEnv = env;

    if (!env.supported || !window.NDEFReader) {
      setIsListening(false);
      setNfcModalError(env.reason);
      return;
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const ndef = new window.NDEFReader();
      setIsListening(true);

      ndef.addEventListener(
        "reading",
        (event) => {
          if (controller.signal.aborted) return;

          if (!event.serialNumber) {
            setNfcModalError(
              "Tag detected without a readable serialNumber. Hold the NTAG424 DNA card flat against the phone and retry."
            );
            stopNfcListener();
            return;
          }

          try {
            const normalizedUid = normalizeSerialNumber(event.serialNumber);
            stopNfcListener();
            void executeCardOperation(normalizedUid, request);
          } catch (uidErr) {
            stopNfcListener();
            setNfcModalError(formatWebNfcError(uidErr));
          }
        },
        { signal: controller.signal }
      );

      ndef.addEventListener(
        "readingerror",
        () => {
          if (controller.signal.aborted) return;
          setNfcModalError(
            "Unable to read NFC tag UID. Keep the card steady on the antenna and try again."
          );
        },
        { signal: controller.signal }
      );

      ndef.scan({ signal: controller.signal }).catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setIsListening(false);
        setNfcModalError(formatWebNfcError(err));
      });
    } catch (err) {
      setIsListening(false);
      setNfcModalError(formatWebNfcError(err));
    }
  };

  const handleCloseModal = () => {
    if (isProcessing) return;
    stopNfcListener();
    setScanRequest(null);
    setNfcModalError(null);
  };

  const handleSimulateTap = (uid: string) => {
    if (!scanRequest || isProcessing) return;
    stopNfcListener();
    void executeCardOperation(uid, scanRequest);
  };

  const handleClearDailyLimit = useCallback(async () => {
    if (!isFirebaseConfigured || isClearingLimit) return;
    setIsClearingLimit(true);
    setFeedback(null);

    try {
      const result = await withTimeout(
        clearDailyLimit(activeCardId),
        FIRESTORE_OP_TIMEOUT_MS
      );
      setFeedback({
        kind: "success",
        title: "Daily Limit Cleared (Testing)",
        message: `Reset daily earned counter from ${result.previousDailyEarned} pts to 0 pts for ${result.householdName} (${result.cardId}).`,
        cardId: result.cardId,
      });
    } catch (error) {
      const msg =
        error instanceof Error
          ? error.message
          : "Failed to clear daily limit in Firestore.";
      setFeedback({
        kind: "error",
        title: "Failed to Clear Limit",
        message: msg,
        cardId: activeCardId,
      });
    } finally {
      setIsClearingLimit(false);
    }
  }, [activeCardId, isClearingLimit]);

  const activeCardSnap =
    cardSnapshot && cardSnapshot.cardId === activeCardId ? cardSnapshot : null;
  const activeTxSnap =
    txSnapshot && txSnapshot.cardId === activeCardId ? txSnapshot : null;

  const cardDoc = activeCardSnap?.card ?? null;
  const transactions = activeTxSnap?.items ?? [];
  const transactionsLoading = isFirebaseConfigured && activeTxSnap === null;
  const connectionError = activeCardSnap?.error ?? activeTxSnap?.error ?? null;
  const connectionState: ConnectionState = !isFirebaseConfigured
    ? "unconfigured"
    : connectionError
      ? "error"
      : activeCardSnap
        ? "connected"
        : "connecting";

  const effectiveDailyEarned = today ? getEffectiveDailyEarned(cardDoc, today) : 0;
  const currentPoints = cardDoc?.points ?? 0;
  const displayHouseholdName =
    cardDoc?.householdName ||
    (activeCardId === DEFAULT_TEST_CARD_UID
      ? DEFAULT_HOUSEHOLD_NAME
      : getDefaultHouseholdName(activeCardId));

  return (
    <div className="min-h-dvh bg-slate-100 text-slate-950 flex flex-col">
      <TopStatusBanner
        connectionState={connectionState}
        connectionError={connectionError}
        nfcEnv={nfcEnv}
        activeCardId={activeCardId}
        householdName={displayHouseholdName}
        points={currentPoints}
        dailyEarnedToday={effectiveDailyEarned}
        cardExists={cardDoc !== null}
      />

      {/* Main Content Area */}
      <main className="flex-1 w-full max-w-lg mx-auto px-3 sm:px-4 pt-3.5 pb-[calc(5.5rem+env(safe-area-inset-bottom))] space-y-4">
        {/* Missing Firebase Env Diagnostic */}
        {!isFirebaseConfigured && (
          <div className="rounded-2xl border-2 border-amber-400 bg-amber-50 p-4 space-y-2 text-amber-950">
            <div className="flex items-center gap-2 font-extrabold text-sm">
              <Settings2 className="w-4 h-4 text-amber-700" />
              Firebase Configuration Required
            </div>
            <p className="text-xs leading-relaxed">
              Copy <code className="font-mono font-bold">.env.local.example</code>{" "}
              to <code className="font-mono font-bold">.env.local</code> and fill in
              your Firestore (<code className="font-mono">us-central1</code>) web app
              credentials. Missing keys:
            </p>
            <ul className="list-disc list-inside text-[11px] font-mono space-y-0.5 text-amber-900">
              {missingFirebaseKeys.map((key) => (
                <li key={key}>{key}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Operation Feedback Banner */}
        {feedback && (
          <div
            role="status"
            className={`rounded-2xl border-2 p-4 flex items-start justify-between gap-3 shadow-xs ${
              feedback.kind === "success"
                ? "bg-emerald-50 border-emerald-500 text-emerald-950"
                : feedback.kind === "warning"
                  ? "bg-amber-50 border-amber-500 text-amber-950"
                  : "bg-rose-50 border-rose-500 text-rose-950"
            }`}
          >
            <div className="flex items-start gap-2.5 min-w-0">
              {feedback.kind === "success" ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
              ) : (
                <AlertOctagon
                  className={`w-5 h-5 shrink-0 mt-0.5 ${
                    feedback.kind === "warning" ? "text-amber-700" : "text-rose-700"
                  }`}
                />
              )}
              <div className="space-y-0.5 min-w-0">
                <p className="text-sm font-extrabold">{feedback.title}</p>
                <p className="text-xs leading-relaxed">{feedback.message}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              aria-label="Dismiss message"
              className="p-1 rounded-lg hover:bg-black/5 shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Active Role Tab */}
        {activeTab === "collector" && (
          <WasteCollectorTab
            dailyEarnedToday={effectiveDailyEarned}
            isConfigured={isFirebaseConfigured}
            onScanToCredit={startScanFromUserGesture}
          />
        )}

        {activeTab === "ration" && (
          <RationShopTab
            activeCardPoints={currentPoints}
            isConfigured={isFirebaseConfigured}
            onScanToRedeem={startScanFromUserGesture}
          />
        )}

        {activeTab === "passbook" && (
          <HouseholdPassbookTab
            activeCardId={activeCardId}
            householdName={displayHouseholdName}
            points={currentPoints}
            dailyEarnedToday={effectiveDailyEarned}
            cardExists={cardDoc !== null}
            transactions={transactions}
            transactionsLoading={transactionsLoading}
            isConfigured={isFirebaseConfigured}
            isClearingLimit={isClearingLimit}
            onScanCardToView={startScanFromUserGesture}
            onSelectDefaultCard={() => setActiveCardId(DEFAULT_TEST_CARD_UID)}
            onClearDailyLimit={() => {
              void handleClearDailyLimit();
            }}
          />
        )}
      </main>

      {/* Bottom Mobile-First Role Switcher */}
      <nav
        aria-label="Role navigation"
        className="fixed bottom-0 inset-x-0 z-30 bg-white border-t border-slate-200 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_20px_rgba(15,23,42,0.08)]"
      >
        <div className="max-w-lg mx-auto grid grid-cols-3 gap-1 px-2 py-2">
          <button
            type="button"
            onClick={() => setActiveTab("collector")}
            className={`min-h-[54px] rounded-xl flex flex-col items-center justify-center gap-1 text-[11px] font-bold transition ${
              activeTab === "collector"
                ? "bg-emerald-600 text-white shadow-xs"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            <Recycle className="w-5 h-5" />
            <span>Waste Collector</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("ration")}
            className={`min-h-[54px] rounded-xl flex flex-col items-center justify-center gap-1 text-[11px] font-bold transition ${
              activeTab === "ration"
                ? "bg-slate-950 text-white shadow-xs"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            <ShoppingBag className="w-5 h-5" />
            <span>Ration Shop</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("passbook")}
            className={`min-h-[54px] rounded-xl flex flex-col items-center justify-center gap-1 text-[11px] font-bold transition ${
              activeTab === "passbook"
                ? "bg-sky-700 text-white shadow-xs"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            <BookOpen className="w-5 h-5" />
            <span>Passbook</span>
          </button>
        </div>
      </nav>

      {/* Web NFC Scan Modal */}
      <NfcScanModal
        request={scanRequest}
        nfcEnv={nfcEnv}
        isListening={isListening}
        isProcessing={isProcessing}
        errorMessage={nfcModalError}
        onSimulateTap={handleSimulateTap}
        onRetryNfc={() => {
          if (scanRequest) {
            startScanFromUserGesture(scanRequest);
          }
        }}
        onClose={handleCloseModal}
      />
    </div>
  );
}

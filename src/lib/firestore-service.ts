import {
  collection,
  doc,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  where,
  type FirestoreError,
  type Unsubscribe,
} from "firebase/firestore";
import {
  DAILY_EARNING_CAP,
  DEFAULT_HOUSEHOLD_NAME,
  DEFAULT_TEST_CARD_UID,
  getLocalDateString,
} from "@/lib/constants";
import { db } from "@/lib/firebase";
import { normalizeSerialNumber } from "@/lib/nfc";
import type { CardDocument, TransactionDocument } from "@/types/recycling";

export class FirebaseNotConfiguredError extends Error {
  constructor() {
    super(
      "Firestore is not configured yet. Add your NEXT_PUBLIC_FIREBASE_* values to .env.local."
    );
    this.name = "FirebaseNotConfiguredError";
  }
}

export class DailyCapExceededError extends Error {
  readonly remainingToday: number;
  readonly dailyEarned: number;
  readonly cap: number;

  constructor(dailyEarned: number, attemptedPoints: number, cap = DAILY_EARNING_CAP) {
    const remainingToday = Math.max(0, cap - dailyEarned);
    super(
      remainingToday === 0
        ? `Daily earning cap of ${cap} pts/day reached for this card.`
        : `Daily cap exceeded: adding +${attemptedPoints} pts exceeds today's remaining allowance of ${remainingToday} pts (${dailyEarned}/${cap} pts used).`
    );
    this.name = "DailyCapExceededError";
    this.remainingToday = remainingToday;
    this.dailyEarned = dailyEarned;
    this.cap = cap;
  }
}

export class InsufficientBalanceError extends Error {
  readonly availablePoints: number;
  readonly requiredPoints: number;
  readonly cardId: string;

  constructor(availablePoints: number, requiredPoints: number, cardId: string) {
    super(
      `Insufficient balance on ${cardId}: available ${availablePoints} pts, required ${requiredPoints} pts.`
    );
    this.name = "InsufficientBalanceError";
    this.availablePoints = availablePoints;
    this.requiredPoints = requiredPoints;
    this.cardId = cardId;
  }
}

function requireFirestore() {
  if (!db) {
    throw new FirebaseNotConfiguredError();
  }
  return db;
}

export function getDefaultHouseholdName(cardId: string): string {
  if (cardId === DEFAULT_TEST_CARD_UID) {
    return DEFAULT_HOUSEHOLD_NAME;
  }
  return `Household (${cardId.slice(-8)})`;
}

export function getEffectiveDailyEarned(
  card: Partial<CardDocument> | null | undefined,
  today: string = getLocalDateString()
): number {
  if (!card) return 0;
  return card.lastEarnedDate === today ? Math.max(0, Number(card.dailyEarned ?? 0)) : 0;
}

export async function ensureCardInitialized(
  rawSerialNumber: string
): Promise<{ cardId: string; card: CardDocument; created: boolean }> {
  const firestore = requireFirestore();
  const cardId = normalizeSerialNumber(rawSerialNumber);
  const cardRef = doc(firestore, "cards", cardId);
  const today = getLocalDateString();

  return runTransaction(firestore, async (tx) => {
    const snap = await tx.get(cardRef);
    if (snap.exists()) {
      const data = snap.data() as CardDocument;
      return {
        cardId,
        card: {
          householdName: data.householdName || getDefaultHouseholdName(cardId),
          points: Number(data.points ?? 0),
          dailyEarned: Number(data.dailyEarned ?? 0),
          lastEarnedDate: data.lastEarnedDate || today,
          lastUpdated: data.lastUpdated ?? null,
        },
        created: false,
      };
    }

    const newCard: CardDocument = {
      householdName: getDefaultHouseholdName(cardId),
      points: 0,
      dailyEarned: 0,
      lastEarnedDate: today,
      lastUpdated: null,
    };

    tx.set(cardRef, {
      ...newCard,
      lastUpdated: serverTimestamp(),
    });

    return {
      cardId,
      card: newCard,
      created: true,
    };
  });
}

export async function creditCardPoints(params: {
  rawSerialNumber: string;
  categoryOrItem: string;
  points: number;
}): Promise<{
  cardId: string;
  householdName: string;
  newBalance: number;
  dailyEarned: number;
  dailyRemaining: number;
}> {
  const firestore = requireFirestore();
  const cardId = normalizeSerialNumber(params.rawSerialNumber);
  const points = Math.round(params.points);

  if (!Number.isFinite(points) || points <= 0) {
    throw new Error("Credit points must be greater than 0.");
  }

  const cardRef = doc(firestore, "cards", cardId);
  const txRef = doc(collection(firestore, "transactions"));
  const today = getLocalDateString();

  return runTransaction(firestore, async (tx) => {
    const snap = await tx.get(cardRef);
    const exists = snap.exists();
    const existing = exists ? (snap.data() as Partial<CardDocument>) : null;

    const householdName =
      existing?.householdName?.trim() || getDefaultHouseholdName(cardId);
    const currentPoints = exists ? Math.max(0, Number(existing?.points ?? 0)) : 0;
    const currentDailyEarned = getEffectiveDailyEarned(existing, today);

    if (currentDailyEarned + points > DAILY_EARNING_CAP) {
      throw new DailyCapExceededError(currentDailyEarned, points, DAILY_EARNING_CAP);
    }

    const updatedDailyEarned = currentDailyEarned + points;
    const updatedBalance = currentPoints + points;

    if (exists) {
      tx.update(cardRef, {
        householdName,
        points: increment(points),
        dailyEarned: updatedDailyEarned,
        lastEarnedDate: today,
        lastUpdated: serverTimestamp(),
      });
    } else {
      tx.set(cardRef, {
        householdName,
        points,
        dailyEarned: updatedDailyEarned,
        lastEarnedDate: today,
        lastUpdated: serverTimestamp(),
      });
    }

    tx.set(txRef, {
      cardId,
      type: "CREDIT",
      categoryOrItem: params.categoryOrItem.trim(),
      pointsDelta: points,
      timestamp: serverTimestamp(),
    });

    return {
      cardId,
      householdName,
      newBalance: updatedBalance,
      dailyEarned: updatedDailyEarned,
      dailyRemaining: Math.max(0, DAILY_EARNING_CAP - updatedDailyEarned),
    };
  });
}

export async function redeemCardPoints(params: {
  rawSerialNumber: string;
  categoryOrItem: string;
  cost: number;
}): Promise<{
  cardId: string;
  householdName: string;
  newBalance: number;
}> {
  const firestore = requireFirestore();
  const cardId = normalizeSerialNumber(params.rawSerialNumber);
  const cost = Math.round(params.cost);

  if (!Number.isFinite(cost) || cost <= 0) {
    throw new Error("Redemption cost must be greater than 0.");
  }

  const cardRef = doc(firestore, "cards", cardId);
  const txRef = doc(collection(firestore, "transactions"));

  return runTransaction(firestore, async (tx) => {
    const snap = await tx.get(cardRef);

    if (!snap.exists()) {
      throw new InsufficientBalanceError(0, cost, cardId);
    }

    const data = snap.data() as Partial<CardDocument>;
    const householdName = data.householdName?.trim() || getDefaultHouseholdName(cardId);
    const currentPoints = Math.max(0, Number(data.points ?? 0));

    if (currentPoints < cost) {
      throw new InsufficientBalanceError(currentPoints, cost, cardId);
    }

    const updatedBalance = currentPoints - cost;

    tx.update(cardRef, {
      points: increment(-cost),
      lastUpdated: serverTimestamp(),
    });

    tx.set(txRef, {
      cardId,
      type: "REDEEM",
      categoryOrItem: params.categoryOrItem.trim(),
      pointsDelta: -cost,
      timestamp: serverTimestamp(),
    });

    return {
      cardId,
      householdName,
      newBalance: updatedBalance,
    };
  });
}

/**
 * Resets a card's daily earned counter to 0 for admin testing.
 */
export async function clearDailyLimit(rawSerialNumber: string): Promise<{
  cardId: string;
  householdName: string;
  previousDailyEarned: number;
}> {
  const firestore = requireFirestore();
  const cardId = normalizeSerialNumber(rawSerialNumber);
  const cardRef = doc(firestore, "cards", cardId);
  const today = getLocalDateString();

  return runTransaction(firestore, async (tx) => {
    const snap = await tx.get(cardRef);
    const exists = snap.exists();
    const existing = exists ? (snap.data() as Partial<CardDocument>) : null;

    const householdName =
      existing?.householdName?.trim() || getDefaultHouseholdName(cardId);
    const currentPoints = exists ? Math.max(0, Number(existing?.points ?? 0)) : 0;
    const previousDailyEarned = getEffectiveDailyEarned(existing, today);

    const payload = {
      householdName,
      points: currentPoints,
      dailyEarned: 0,
      lastEarnedDate: today,
      lastUpdated: serverTimestamp(),
    };

    if (exists) {
      tx.update(cardRef, payload);
    } else {
      tx.set(cardRef, payload);
    }

    return {
      cardId,
      householdName,
      previousDailyEarned,
    };
  });
}

export function subscribeToCard(
  cardId: string,
  onData: (card: CardDocument | null) => void,
  onError: (error: FirestoreError) => void
): Unsubscribe {
  const firestore = requireFirestore();
  const normalizedId = normalizeSerialNumber(cardId);
  const cardRef = doc(firestore, "cards", normalizedId);

  return onSnapshot(
    cardRef,
    (snapshot) => {
      if (!snapshot.exists()) {
        onData(null);
        return;
      }
      const data = snapshot.data() as Partial<CardDocument>;
      onData({
        householdName: data.householdName || getDefaultHouseholdName(normalizedId),
        points: Number(data.points ?? 0),
        dailyEarned: Number(data.dailyEarned ?? 0),
        lastEarnedDate: data.lastEarnedDate || getLocalDateString(),
        lastUpdated: data.lastUpdated ?? null,
      });
    },
    onError
  );
}

export function subscribeToTransactions(
  cardId: string,
  onData: (transactions: TransactionDocument[]) => void,
  onError: (error: FirestoreError) => void
): Unsubscribe {
  const firestore = requireFirestore();
  const normalizedId = normalizeSerialNumber(cardId);
  const txCollection = collection(firestore, "transactions");

  let fallbackUnsub: Unsubscribe | null = null;
  let primaryUnsub: Unsubscribe | null = null;

  const indexedQuery = query(
    txCollection,
    where("cardId", "==", normalizedId),
    orderBy("timestamp", "desc"),
    limit(30)
  );

  primaryUnsub = onSnapshot(
    indexedQuery,
    (snapshot) => {
      const items: TransactionDocument[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        return {
          id: docSnap.id,
          cardId: String(data.cardId ?? normalizedId),
          type: data.type === "REDEEM" ? "REDEEM" : "CREDIT",
          categoryOrItem: String(data.categoryOrItem ?? ""),
          pointsDelta: Number(data.pointsDelta ?? 0),
          timestamp: data.timestamp ?? null,
        };
      });
      onData(items);
    },
    (error) => {
      // If the composite index on (cardId, timestamp) has not been deployed yet,
      // gracefully fall back to an unindexed cardId filter with client-side sorting.
      if (error.code === "failed-precondition") {
        const fallbackQuery = query(
          txCollection,
          where("cardId", "==", normalizedId)
        );
        fallbackUnsub = onSnapshot(
          fallbackQuery,
          (snapshot) => {
            const items: TransactionDocument[] = snapshot.docs
              .map((docSnap) => {
                const data = docSnap.data();
                return {
                  id: docSnap.id,
                  cardId: String(data.cardId ?? normalizedId),
                  type: data.type === "REDEEM" ? "REDEEM" : "CREDIT",
                  categoryOrItem: String(data.categoryOrItem ?? ""),
                  pointsDelta: Number(data.pointsDelta ?? 0),
                  timestamp: data.timestamp ?? null,
                } satisfies TransactionDocument;
              })
              .sort((a, b) => {
                const aMs = a.timestamp?.toMillis() ?? Number.MAX_SAFE_INTEGER;
                const bMs = b.timestamp?.toMillis() ?? Number.MAX_SAFE_INTEGER;
                return bMs - aMs;
              })
              .slice(0, 30);
            onData(items);
          },
          onError
        );
        return;
      }

      onError(error);
    }
  );

  return () => {
    primaryUnsub?.();
    fallbackUnsub?.();
  };
}

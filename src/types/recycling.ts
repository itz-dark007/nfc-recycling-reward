import type { Timestamp } from "firebase/firestore";

export type TransactionType = "CREDIT" | "REDEEM";

export type ActiveTab = "collector" | "ration" | "passbook";

export type ScanMode = "CREDIT" | "REDEEM" | "LOOKUP";

export interface CardDocument {
  householdName: string;
  points: number;
  dailyEarned: number;
  lastEarnedDate: string;
  lastUpdated: Timestamp | null;
}

export interface TransactionDocument {
  id: string;
  cardId: string;
  type: TransactionType;
  categoryOrItem: string;
  pointsDelta: number;
  timestamp: Timestamp | null;
}

export interface WasteCategoryOption {
  id: string;
  label: string;
  description: string;
  points: number;
  accent: "emerald" | "lime" | "amber";
}

export interface RationItemOption {
  id: string;
  label: string;
  unit: string;
  cost: number;
}

export interface ScanRequest {
  mode: ScanMode;
  label: string;
  points: number;
}

export interface OperationFeedback {
  kind: "success" | "error" | "warning";
  title: string;
  message: string;
  cardId?: string;
}

import type { RationItemOption, WasteCategoryOption } from "@/types/recycling";

export const DEFAULT_TEST_CARD_UID = "04:37:95:0A:E4:16:90";
export const DEFAULT_HOUSEHOLD_NAME = "Household #001 - Ramanagara";
export const DAILY_EARNING_CAP = 100;
export const CUSTOM_KG_TO_POINTS_RATE = 10;

export const WASTE_CATEGORIES: WasteCategoryOption[] = [
  {
    id: "dry-recyclables",
    label: "Dry Recyclables",
    description: "Clean plastic, paper, cardboard, glass",
    points: 15,
    accent: "emerald",
  },
  {
    id: "wet-organic",
    label: "Wet Organic",
    description: "Kitchen & compostable bio-waste",
    points: 10,
    accent: "lime",
  },
  {
    id: "ewaste-metal",
    label: "E-Waste / Metal",
    description: "Scrap metal, batteries, small electronics",
    points: 25,
    accent: "amber",
  },
];

export const RATION_ITEMS: RationItemOption[] = [
  {
    id: "rice-2kg",
    label: "Rice 2kg",
    unit: "2 kg pack",
    cost: 20,
  },
  {
    id: "toor-dal-1kg",
    label: "Toor Dal 1kg",
    unit: "1 kg pack",
    cost: 30,
  },
  {
    id: "cooking-oil-1l",
    label: "Cooking Oil 1L",
    unit: "1 litre pouch",
    cost: 35,
  },
];

/**
 * Returns YYYY-MM-DD in the device's local timezone for daily cap resets.
 */
export function getLocalDateString(date: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

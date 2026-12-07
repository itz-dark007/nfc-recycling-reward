"use client";

import React, { useState } from "react";
import {
  AlertCircle,
  Nfc,
  Package,
  ShoppingBasket,
  SlidersHorizontal,
} from "lucide-react";
import { RATION_ITEMS } from "@/lib/constants";
import type { ScanRequest } from "@/types/recycling";

interface RationShopTabProps {
  activeCardPoints: number;
  isConfigured: boolean;
  onScanToRedeem: (request: ScanRequest) => void;
}

export function RationShopTab({
  activeCardPoints,
  isConfigured,
  onScanToRedeem,
}: RationShopTabProps) {
  const [selectedId, setSelectedId] = useState<string>(RATION_ITEMS[0].id);
  const [customItemName, setCustomItemName] = useState<string>("Wheat Flour 1kg");
  const [customCostInput, setCustomCostInput] = useState<string>("15");

  const isCustom = selectedId === "custom";
  const selectedPreset = RATION_ITEMS.find((item) => item.id === selectedId);

  const cost = isCustom
    ? Math.max(0, Math.round(parseFloat(customCostInput) || 0))
    : (selectedPreset?.cost ?? 0);

  const itemLabel = isCustom
    ? customItemName.trim() || "Custom Ration Item"
    : (selectedPreset?.label ?? "Ration Item");

  const activeCardShortfall = cost > activeCardPoints;
  const canScan = isConfigured && cost > 0;

  return (
    <section className="space-y-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <h2 className="text-base font-extrabold text-slate-950">
              1. Choose Ration / Grocery Item
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Select subsidized groceries to deduct points on card tap.
            </p>
          </div>
          <span className="shrink-0 rounded-lg bg-slate-100 border border-slate-200 px-2.5 py-1 text-[11px] font-bold text-slate-800">
            Bal: {activeCardPoints} pts
          </span>
        </div>

        {/* Preset Ration Items */}
        <div className="grid grid-cols-1 gap-2.5">
          {RATION_ITEMS.map((item) => {
            const active = selectedId === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedId(item.id)}
                className={`w-full text-left rounded-xl p-3.5 border-2 transition flex items-center justify-between gap-3 min-h-[64px] ${
                  active
                    ? "border-amber-600 bg-amber-50 shadow-xs"
                    : "border-slate-200 bg-white hover:border-slate-300"
                }`}
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                      active
                        ? "bg-amber-600 text-white"
                        : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    <Package className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-bold text-sm text-slate-950 truncate">
                      {item.label}
                    </p>
                    <p className="text-xs text-slate-600 truncate">{item.unit}</p>
                  </div>
                </div>
                <span
                  className={`shrink-0 rounded-lg px-2.5 py-1 text-sm font-black tabular-nums ${
                    active
                      ? "bg-amber-700 text-white"
                      : "bg-amber-100 text-amber-950"
                  }`}
                >
                  {item.cost} pts
                </span>
              </button>
            );
          })}

          {/* Custom Point Deduction */}
          <div
            className={`rounded-xl border-2 transition overflow-hidden ${
              isCustom
                ? "border-amber-600 bg-amber-50/70"
                : "border-slate-200 bg-white"
            }`}
          >
            <button
              type="button"
              onClick={() => setSelectedId("custom")}
              className="w-full text-left p-3.5 flex items-center justify-between gap-3 min-h-[64px]"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    isCustom
                      ? "bg-amber-600 text-white"
                      : "bg-slate-100 text-slate-700"
                  }`}
                >
                  <SlidersHorizontal className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="font-bold text-sm text-slate-950">
                    Custom Point Deduction
                  </p>
                  <p className="text-xs text-slate-600">
                    Enter any item label and point cost
                  </p>
                </div>
              </div>
              <span
                className={`shrink-0 rounded-lg px-2.5 py-1 text-sm font-black tabular-nums ${
                  isCustom
                    ? "bg-amber-700 text-white"
                    : "bg-slate-100 text-slate-800"
                }`}
              >
                {isCustom ? `${cost} pts` : "Custom"}
              </span>
            </button>

            {isCustom && (
              <div className="px-3.5 pb-3.5 pt-2 border-t border-amber-200 bg-white/80 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label
                    htmlFor="custom-ration-item"
                    className="block text-[11px] font-bold text-slate-700 mb-1"
                  >
                    Item Name
                  </label>
                  <input
                    id="custom-ration-item"
                    type="text"
                    value={customItemName}
                    onChange={(e) => setCustomItemName(e.target.value)}
                    placeholder="Wheat Flour 1kg"
                    maxLength={48}
                    className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 text-base font-medium text-slate-950 focus:outline-none focus:ring-2 focus:ring-amber-600"
                  />
                </div>
                <div>
                  <label
                    htmlFor="custom-ration-cost"
                    className="block text-[11px] font-bold text-slate-700 mb-1"
                  >
                    Points Cost
                  </label>
                  <input
                    id="custom-ration-cost"
                    type="number"
                    inputMode="numeric"
                    min="1"
                    max="1000"
                    step="1"
                    value={customCostInput}
                    onChange={(e) => setCustomCostInput(e.target.value)}
                    className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 text-base font-bold text-slate-950 focus:outline-none focus:ring-2 focus:ring-amber-600"
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Redemption Check & Action */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 space-y-3">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-slate-700 flex items-center gap-1.5">
            <ShoppingBasket className="w-4 h-4 text-amber-600" />
            Selected Deduction
          </span>
          <span className="font-extrabold text-slate-950">
            {itemLabel} · {cost} pts
          </span>
        </div>

        {activeCardShortfall && cost > 0 && (
          <div className="rounded-xl bg-rose-50 border border-rose-300 px-3 py-2.5 flex items-start gap-2 text-xs text-rose-900">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <span>
              Active card has <strong>{activeCardPoints} pts</strong> (needs{" "}
              <strong>{cost} pts</strong>). Tapping that card will be blocked by
              the insufficient-balance guard; you may still tap another household&apos;s
              card.
            </span>
          </div>
        )}

        <button
          type="button"
          disabled={!canScan}
          onClick={() =>
            onScanToRedeem({
              mode: "REDEEM",
              label: itemLabel,
              points: cost,
            })
          }
          className="w-full min-h-[56px] rounded-xl bg-slate-950 text-white font-extrabold text-base px-5 flex items-center justify-center gap-2.5 shadow-md hover:bg-slate-800 active:scale-[0.99] transition disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Nfc className="w-5 h-5 text-amber-400" />
          <span>Scan Card to Redeem {cost > 0 ? `(-${cost} pts)` : ""}</span>
        </button>
      </div>
    </section>
  );
}

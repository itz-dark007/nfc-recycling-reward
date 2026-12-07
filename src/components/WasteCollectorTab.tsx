"use client";

import React, { useState } from "react";
import {
  Cpu,
  Leaf,
  Nfc,
  Recycle,
  Scale,
  Sparkles,
} from "lucide-react";
import {
  CUSTOM_KG_TO_POINTS_RATE,
  DAILY_EARNING_CAP,
  WASTE_CATEGORIES,
} from "@/lib/constants";
import type { ScanRequest } from "@/types/recycling";

interface WasteCollectorTabProps {
  dailyEarnedToday: number;
  isConfigured: boolean;
  onScanToCredit: (request: ScanRequest) => void;
}

export function WasteCollectorTab({
  dailyEarnedToday,
  isConfigured,
  onScanToCredit,
}: WasteCollectorTabProps) {
  const [selectedId, setSelectedId] = useState<string>(WASTE_CATEGORIES[0].id);
  const [customMode, setCustomMode] = useState<"weight" | "points">("weight");
  const [customWeightKg, setCustomWeightKg] = useState<string>("1.5");
  const [customPointsInput, setCustomPointsInput] = useState<string>("20");
  const [customLabel, setCustomLabel] = useState<string>("Mixed Segregated Waste");

  const isCustom = selectedId === "custom";
  const selectedPreset = WASTE_CATEGORIES.find((c) => c.id === selectedId);

  const computedCustomPoints =
    customMode === "weight"
      ? Math.max(
          0,
          Math.round((parseFloat(customWeightKg) || 0) * CUSTOM_KG_TO_POINTS_RATE)
        )
      : Math.max(0, Math.round(parseFloat(customPointsInput) || 0));

  const pointsToCredit = isCustom
    ? computedCustomPoints
    : (selectedPreset?.points ?? 0);

  const categoryLabel = isCustom
    ? customMode === "weight"
      ? `${customLabel.trim() || "Custom Waste"} (${parseFloat(customWeightKg) || 0} kg)`
      : customLabel.trim() || "Custom Waste Credit"
    : (selectedPreset?.label ?? "Waste Credit");

  const dailyRemaining = Math.max(0, DAILY_EARNING_CAP - dailyEarnedToday);
  const exceedsActiveCardCap = pointsToCredit > dailyRemaining;
  const canScan = isConfigured && pointsToCredit > 0;

  const getCategoryIcon = (id: string) => {
    switch (id) {
      case "dry-recyclables":
        return <Recycle className="w-5 h-5" />;
      case "wet-organic":
        return <Leaf className="w-5 h-5" />;
      default:
        return <Cpu className="w-5 h-5" />;
    }
  };

  return (
    <section className="space-y-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <h2 className="text-base font-extrabold text-slate-950">
              1. Select Segregated Waste
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Tap a category or enter custom weight/points, then scan the household card.
            </p>
          </div>
          <span className="shrink-0 rounded-lg bg-slate-100 border border-slate-200 px-2.5 py-1 text-[11px] font-bold text-slate-800">
            Cap: {DAILY_EARNING_CAP}/day
          </span>
        </div>

        {/* Preset Waste Categories */}
        <div className="grid grid-cols-1 gap-2.5">
          {WASTE_CATEGORIES.map((category) => {
            const active = selectedId === category.id;
            return (
              <button
                key={category.id}
                type="button"
                onClick={() => setSelectedId(category.id)}
                className={`w-full text-left rounded-xl p-3.5 border-2 transition flex items-center justify-between gap-3 min-h-[64px] ${
                  active
                    ? "border-emerald-600 bg-emerald-50 shadow-xs"
                    : "border-slate-200 bg-white hover:border-slate-300"
                }`}
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                      active
                        ? "bg-emerald-600 text-white"
                        : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {getCategoryIcon(category.id)}
                  </div>
                  <div className="min-w-0">
                    <p className="font-bold text-sm text-slate-950 truncate">
                      {category.label}
                    </p>
                    <p className="text-xs text-slate-600 truncate">
                      {category.description}
                    </p>
                  </div>
                </div>
                <span
                  className={`shrink-0 rounded-lg px-2.5 py-1 text-sm font-black tabular-nums ${
                    active
                      ? "bg-emerald-700 text-white"
                      : "bg-emerald-100 text-emerald-900"
                  }`}
                >
                  +{category.points} pts
                </span>
              </button>
            );
          })}

          {/* Custom Weight / Points Option */}
          <div
            className={`rounded-xl border-2 transition overflow-hidden ${
              isCustom
                ? "border-emerald-600 bg-emerald-50/70"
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
                      ? "bg-emerald-600 text-white"
                      : "bg-slate-100 text-slate-700"
                  }`}
                >
                  <Scale className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="font-bold text-sm text-slate-950">
                    Custom Weight / Points
                  </p>
                  <p className="text-xs text-slate-600">
                    Calculate by kg ({CUSTOM_KG_TO_POINTS_RATE} pts/kg) or enter points
                  </p>
                </div>
              </div>
              <span
                className={`shrink-0 rounded-lg px-2.5 py-1 text-sm font-black tabular-nums ${
                  isCustom
                    ? "bg-emerald-700 text-white"
                    : "bg-slate-100 text-slate-800"
                }`}
              >
                {isCustom ? `+${computedCustomPoints} pts` : "Custom"}
              </span>
            </button>

            {isCustom && (
              <div className="px-3.5 pb-3.5 pt-2 border-t border-emerald-200 space-y-3 bg-white/80">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setCustomMode("weight")}
                    className={`min-h-[40px] rounded-lg text-xs font-bold border transition ${
                      customMode === "weight"
                        ? "bg-slate-900 text-white border-slate-900"
                        : "bg-white text-slate-700 border-slate-300"
                    }`}
                  >
                    By Weight (kg)
                  </button>
                  <button
                    type="button"
                    onClick={() => setCustomMode("points")}
                    className={`min-h-[40px] rounded-lg text-xs font-bold border transition ${
                      customMode === "points"
                        ? "bg-slate-900 text-white border-slate-900"
                        : "bg-white text-slate-700 border-slate-300"
                    }`}
                  >
                    Direct Points
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label
                      htmlFor="custom-waste-label"
                      className="block text-[11px] font-bold text-slate-700 mb-1"
                    >
                      Category / Note
                    </label>
                    <input
                      id="custom-waste-label"
                      type="text"
                      value={customLabel}
                      onChange={(e) => setCustomLabel(e.target.value)}
                      placeholder="Mixed Segregated Waste"
                      maxLength={48}
                      className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 text-base font-medium text-slate-950 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                    />
                  </div>

                  {customMode === "weight" ? (
                    <div>
                      <label
                        htmlFor="custom-waste-kg"
                        className="block text-[11px] font-bold text-slate-700 mb-1"
                      >
                        Weight (kg) · {CUSTOM_KG_TO_POINTS_RATE} pts/kg
                      </label>
                      <input
                        id="custom-waste-kg"
                        type="number"
                        inputMode="decimal"
                        min="0.1"
                        max="10"
                        step="0.1"
                        value={customWeightKg}
                        onChange={(e) => setCustomWeightKg(e.target.value)}
                        className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 text-base font-bold text-slate-950 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                      />
                    </div>
                  ) : (
                    <div>
                      <label
                        htmlFor="custom-waste-pts"
                        className="block text-[11px] font-bold text-slate-700 mb-1"
                      >
                        Points to Credit (1–{DAILY_EARNING_CAP})
                      </label>
                      <input
                        id="custom-waste-pts"
                        type="number"
                        inputMode="numeric"
                        min="1"
                        max={DAILY_EARNING_CAP}
                        step="1"
                        value={customPointsInput}
                        onChange={(e) => setCustomPointsInput(e.target.value)}
                        className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 text-base font-bold text-slate-950 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                      />
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Daily Cap Indicator & Scan Trigger */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 space-y-3">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-slate-700 flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-emerald-600" />
            Active Card Daily Allowance
          </span>
          <span className="font-extrabold text-slate-950 tabular-nums">
            {dailyRemaining} / {DAILY_EARNING_CAP} pts left today
          </span>
        </div>

        <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all ${
              dailyRemaining === 0 ? "bg-rose-500" : "bg-emerald-600"
            }`}
            style={{
              width: `${Math.min(100, (dailyEarnedToday / DAILY_EARNING_CAP) * 100)}%`,
            }}
          />
        </div>

        {exceedsActiveCardCap && (
          <p className="text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-300 rounded-lg px-3 py-2">
            Active card only has {dailyRemaining} pts remaining today. Scanning a
            different household card will check that card&apos;s own daily limit.
          </p>
        )}

        <button
          type="button"
          disabled={!canScan}
          onClick={() =>
            onScanToCredit({
              mode: "CREDIT",
              label: categoryLabel,
              points: pointsToCredit,
            })
          }
          className="w-full min-h-[56px] rounded-xl bg-emerald-600 text-white font-extrabold text-base px-5 flex items-center justify-center gap-2.5 shadow-md hover:bg-emerald-700 active:scale-[0.99] transition disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Nfc className="w-5 h-5" />
          <span>
            Scan Card to Credit{" "}
            {pointsToCredit > 0 ? `(+${pointsToCredit} pts)` : ""}
          </span>
        </button>
      </div>
    </section>
  );
}

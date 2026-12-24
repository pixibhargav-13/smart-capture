"use client";

import { useState, useMemo } from "react";
import { useApp } from "@/lib/context";
import BarChart from "@/components/BarChart";
import CountUp from "@/components/CountUp";
import { BarChart3, TrendingUp, Clock, Activity, ChevronDown } from "lucide-react";

// ── helpers ────────────────────────────────────────────────────────────────

function pcsPerHour(cycleTimeSeconds: number | null, partsCount: number | null, intervalMinutes: number): number | null {
  // Best: cycle time → exact pcs/hr
  if (cycleTimeSeconds && cycleTimeSeconds > 0) return Math.round(3600 / cycleTimeSeconds);
  // Fallback: partsCount over the capture interval
  if (partsCount && partsCount > 0 && intervalMinutes > 0) return Math.round(partsCount / (intervalMinutes / 60));
  return null;
}

// Date-range filter helper — returns entries within last N hours
function withinHours(isoDate: string, hours: number): boolean {
  return Date.now() - new Date(isoDate).getTime() <= hours * 3_600_000;
}

// Trend sparkline — last N entries for a single entity
interface SparklineProps {
  values: number[];
  color: string;
}
function Sparkline({ values, color }: SparklineProps) {
  if (values.length < 2) return null;
  const max = Math.max(...values, 1);
  const w = 80, h = 28;
  const pts = values.map((v, i) => {
    const x = (i / (values.length - 1)) * w;
    const y = h - (v / max) * h;
    return `${x},${y}`;
  }).join(" ");
  return (
    <svg width={w} height={h} className="inline-block">
      <polyline className="draw" pathLength={1} points={pts} fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" />
    </svg>
  );
}

// ── page ───────────────────────────────────────────────────────────────────

type Range = "8h" | "24h" | "7d" | "all";

export default function ChartsPage() {
  const { productionEntries, machines, employees, settings } = useApp();
  const [tab, setTab] = useState<"machine" | "employee">("machine");
  const [range, setRange] = useState<Range>("24h");

  // Filter entries by range
  const filtered = useMemo(() => {
    const rangeHours: Record<Range, number> = { "8h": 8, "24h": 24, "7d": 168, "all": 99999 };
    return productionEntries.filter((e) => withinHours(e.capturedAt, rangeHours[range]));
  }, [productionEntries, range]);

  // ── BY MACHINE ──────────────────────────────────────────────────────────
  const machineData = useMemo(() => {
    return machines.map((m) => {
      const entries = filtered.filter((e) => e.machineId === m.id);
      if (entries.length === 0) return null;

      // Best cycle time: median of non-null cycleTimeSeconds values
      const ctSamples = entries.map((e) => e.cycleTimeSeconds).filter((v): v is number => v != null && v > 0);
      const medianCt = ctSamples.length > 0
        ? ctSamples.sort((a, b) => a - b)[Math.floor(ctSamples.length / 2)]
        : null;

      // Fallback: average partsCount / interval
      const avgParts = entries.reduce((s, e) => s + (e.partsCount ?? 0), 0) / entries.length;
      const rate = pcsPerHour(medianCt, avgParts, settings.captureIntervalMinutes);

      // Trend: pcs/hr per capture (chronological)
      const trend = [...entries]
        .sort((a, b) => new Date(a.capturedAt).getTime() - new Date(b.capturedAt).getTime())
        .map((e) => pcsPerHour(e.cycleTimeSeconds, e.partsCount, settings.captureIntervalMinutes) ?? 0);

      const totalParts = entries.reduce((s, e) => s + (e.partsCount ?? 0), 0);

      return { id: m.id, label: m.name, value: rate ?? 0, sub: m.type, trend, totalParts, entries: entries.length };
    }).filter(Boolean) as { id: string; label: string; value: number; sub: string; trend: number[]; totalParts: number; entries: number }[];
  }, [filtered, machines, settings.captureIntervalMinutes]);

  // ── BY EMPLOYEE ─────────────────────────────────────────────────────────
  const employeeData = useMemo(() => {
    return employees.map((emp) => {
      const entries = filtered.filter((e) => e.operatorName === emp.name);
      if (entries.length === 0) return null;

      const ctSamples = entries.map((e) => e.cycleTimeSeconds).filter((v): v is number => v != null && v > 0);
      const medianCt = ctSamples.length > 0
        ? ctSamples.sort((a, b) => a - b)[Math.floor(ctSamples.length / 2)]
        : null;

      const avgParts = entries.reduce((s, e) => s + (e.partsCount ?? 0), 0) / entries.length;
      const rate = pcsPerHour(medianCt, avgParts, settings.captureIntervalMinutes);

      const trend = [...entries]
        .sort((a, b) => new Date(a.capturedAt).getTime() - new Date(b.capturedAt).getTime())
        .map((e) => pcsPerHour(e.cycleTimeSeconds, e.partsCount, settings.captureIntervalMinutes) ?? 0);

      const totalParts = entries.reduce((s, e) => s + (e.partsCount ?? 0), 0);
      const assignedMachineNames = emp.assignedMachines
        .map((mid) => machines.find((m) => m.id === mid)?.name)
        .filter(Boolean)
        .join(", ");

      return { id: emp.id, label: emp.name, value: rate ?? 0, sub: assignedMachineNames || "—", trend, totalParts, entries: entries.length };
    }).filter(Boolean) as { id: string; label: string; value: number; sub: string; trend: number[]; totalParts: number; entries: number }[];
  }, [filtered, employees, machines, settings.captureIntervalMinutes]);

  const chartData = tab === "machine" ? machineData : employeeData;

  // Summary KPIs
  const totalParts = filtered.reduce((s, e) => s + (e.partsCount ?? 0), 0);
  const avgRate = chartData.length > 0
    ? Math.round(chartData.reduce((s, d) => s + d.value, 0) / chartData.filter((d) => d.value > 0).length || 0)
    : 0;
  const topPerformer = [...chartData].sort((a, b) => b.value - a.value)[0];

  return (
    <div>
      <div className="mb-4 hidden sm:block">
        <h1 className="text-2xl font-semibold tracking-tight text-gray-900">Production Charts</h1>
        <p className="text-gray-500 mt-1">pcs/hour performance by machine and employee</p>
      </div>

      {/* KPI row */}
      <div className="stagger grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 mb-6">
        <div className="card p-4">
          <p className="text-xs text-gray-500 font-medium mb-1">Total Parts</p>
          <p className="text-2xl font-semibold tracking-tight text-gray-900"><CountUp value={totalParts} /></p>
          <p className="text-xs text-gray-400 mt-0.5">in selected range</p>
        </div>
        <div className="card p-4">
          <p className="text-xs text-gray-500 font-medium mb-1">Avg pcs/hr</p>
          <p className="text-2xl font-bold text-primary-600"><CountUp value={avgRate > 0 ? avgRate : "—"} /></p>
          <p className="text-xs text-gray-400 mt-0.5">across active {tab}s</p>
        </div>
        <div className="card p-4">
          <p className="text-xs text-gray-500 font-medium mb-1">Top {tab === "machine" ? "Machine" : "Operator"}</p>
          <p className="text-lg font-bold text-green-700 truncate">{topPerformer?.label ?? "—"}</p>
          <p className="text-xs text-gray-400 mt-0.5">{topPerformer ? `${topPerformer.value} pcs/hr` : "no data"}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs text-gray-500 font-medium mb-1">Captures</p>
          <p className="text-2xl font-semibold tracking-tight text-gray-900"><CountUp value={filtered.length} /></p>
          <p className="text-xs text-gray-400 mt-0.5">photos analyzed</p>
        </div>
      </div>

      {/* Controls */}
      <div className="flex items-center justify-between gap-3 mb-5">
        {/* Tab */}
        <div className="flex bg-gray-100 rounded-lg p-1 gap-1">
          <button
            onClick={() => setTab("machine")}
            className={`px-3 sm:px-4 py-1.5 rounded-md text-xs sm:text-sm font-medium transition-colors ${tab === "machine" ? "bg-white shadow text-gray-900" : "text-gray-500 hover:text-gray-700"}`}
          >
            Machine
          </button>
          <button
            onClick={() => setTab("employee")}
            className={`px-3 sm:px-4 py-1.5 rounded-md text-xs sm:text-sm font-medium transition-colors ${tab === "employee" ? "bg-white shadow text-gray-900" : "text-gray-500 hover:text-gray-700"}`}
          >
            Employee
          </button>
        </div>

        {/* Range selector */}
        <div className="relative">
          <select
            value={range}
            onChange={(e) => setRange(e.target.value as Range)}
            className="appearance-none bg-white border border-gray-200 rounded-lg pl-2.5 pr-7 py-1.5 text-xs sm:text-sm font-medium text-gray-700 focus:outline-none focus:ring-2 focus:ring-primary-500 cursor-pointer"
          >
            <option value="8h">8 hours</option>
            <option value="24h">24 hours</option>
            <option value="7d">7 days</option>
            <option value="all">All time</option>
          </select>
          <ChevronDown className="absolute right-1.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 pointer-events-none" />
        </div>
      </div>

      {/* Main bar chart */}
      <div className="card p-5 mb-5">
        <div className="flex items-center gap-2 mb-4">
          <BarChart3 className="w-5 h-5 text-primary-600" />
          <h2 className="font-bold text-gray-900">
            {tab === "machine" ? "Machine Output" : "Employee Output"} — pcs / hour
          </h2>
        </div>
        <BarChart key={tab} bars={chartData} color={tab === "machine" ? "#3e7dfc" : "#22c1dc"} />
        <p className="mt-4 text-xs text-gray-400">Calculated from cycle time, or from the capture rate when no cycle time was read.</p>
      </div>

      {/* Detail cards */}
      {chartData.length > 0 && (
        <div className="stagger grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {chartData.map((d) => (
            <div key={d.id} className="card p-4">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <p className="font-bold text-gray-900">{d.label}</p>
                  <p className="text-xs text-gray-400 mt-0.5">{d.sub}</p>
                </div>
                <span className={`text-lg font-bold ${d.value >= avgRate && avgRate > 0 ? "text-green-600" : "text-gray-700"}`}>
                  {d.value > 0 ? `${d.value}` : "—"}
                  <span className="text-xs font-normal text-gray-400 ml-1">pcs/hr</span>
                </span>
              </div>

              <div className="flex items-center justify-between text-xs text-gray-500 mb-2">
                <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {d.entries} captures</span>
                <span className="flex items-center gap-1"><TrendingUp className="w-3 h-3" /> {d.totalParts} parts</span>
              </div>

              {d.trend.length >= 2 && (
                <div className="flex items-center gap-2 mt-2">
                  <span className="text-xs text-gray-400">Trend</span>
                  <Sparkline
                    values={d.trend}
                    color={tab === "machine" ? "#3e7dfc" : "#22c1dc"}
                  />
                  {d.trend.length >= 2 && (() => {
                    const delta = d.trend[d.trend.length - 1] - d.trend[0];
                    return (
                      <span className={`text-xs font-semibold ml-auto ${delta >= 0 ? "text-green-600" : "text-red-500"}`}>
                        {delta >= 0 ? "+" : ""}{delta} pcs/hr
                      </span>
                    );
                  })()}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {chartData.length === 0 && (
        <div className="card p-12 text-center text-gray-400">
          <Activity className="w-10 h-10 mx-auto mb-3 opacity-40" />
          <p className="font-medium">No production data in this time range</p>
          <p className="text-sm mt-1">Capture some CNC photos to see charts here</p>
        </div>
      )}
    </div>
  );
}

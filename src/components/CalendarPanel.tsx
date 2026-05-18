"use client";

import { useMemo, useState, useEffect, useCallback } from "react";
import { TaskItem } from "@/app/page";

type DayType = "work" | "shift" | "off" | "paid-leave";

type ShiftEntry = {
  type: DayType;
  start?: string;       // シフト開始 "09:00"
  end?: string;         // シフト終了 "18:00"
  actualStart?: string; // 実稼働開始
  actualEnd?: string;   // 実稼働終了
};

type ShiftData = Record<string, ShiftEntry>;

const DAY_LABELS = ["月", "火", "水", "木", "金", "土", "日"];

const DAY_CONFIG: Record<DayType, { label: string; color: string; bg: string; darkBg: string }> = {
  "work":       { label: "出勤",   color: "#6366F1", bg: "rgba(99,102,241,0.10)",  darkBg: "rgba(99,102,241,0.18)"  },
  "shift":      { label: "シフト", color: "#F59E0B", bg: "rgba(245,158,11,0.10)",  darkBg: "rgba(245,158,11,0.18)"  },
  "off":        { label: "休み",   color: "#EF4444", bg: "rgba(239,68,68,0.10)",   darkBg: "rgba(239,68,68,0.18)"   },
  "paid-leave": { label: "有給",   color: "#10B981", bg: "rgba(16,185,129,0.10)",  darkBg: "rgba(16,185,129,0.18)"  },
};

const TODAY = new Date().toISOString().split("T")[0];

function toDateKey(year: number, month: number, day: number): string {
  return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function buildCells(year: number, month: number) {
  const firstDay = new Date(year, month, 1);
  const startOffset = (firstDay.getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: Array<{ day: number; dateKey: string } | null> = [];
  for (let i = 0; i < startOffset; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push({ day: d, dateKey: toDateKey(year, month, d) });
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

/* "09:00" → "9"、"09:30" → "9:30" */
function fmtHour(t: string): string {
  const [h, m] = t.split(":").map(Number);
  return m === 0 ? `${h}` : `${h}:${String(m).padStart(2, "0")}`;
}

function toMin(t: string): number {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
}

function fmtDuration(start: string, end: string): string {
  const diff = toMin(end) - toMin(start);
  if (diff <= 0) return "";
  const h = Math.floor(diff / 60);
  const m = diff % 60;
  return h > 0 ? (m > 0 ? `${h}h${m}m` : `${h}h`) : `${m}m`;
}

function fmtTime(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return h > 0 ? (m > 0 ? `${h}h ${m}m` : `${h}h`) : `${m}m`;
}

function statsOf(year: number, month: number, shiftData: ShiftData): Record<DayType, number> {
  const n = new Date(year, month + 1, 0).getDate();
  const c: Record<DayType, number> = { work: 0, shift: 0, off: 0, "paid-leave": 0 };
  for (let d = 1; d <= n; d++) {
    const e = shiftData[toDateKey(year, month, d)];
    if (e) c[e.type]++;
  }
  return c;
}

/* 旧フォーマットからの移行 */
function migrate(raw: unknown): ShiftData {
  if (!raw || typeof raw !== "object") return {};
  const result: ShiftData = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof v === "string")                            result[k] = { type: v as DayType };
    else if (v && typeof v === "object" && "type" in v)  result[k] = v as ShiftEntry;
  }
  return result;
}

type Props = {
  selectedDate: string;
  onDateChange: (d: string) => void;
  tasks: TaskItem[];
};

export default function CalendarPanel({ selectedDate, onDateChange, tasks }: Props) {
  const [shiftData, setShiftData] = useState<ShiftData>({});
  const [viewYear,  setViewYear]  = useState(() => parseInt(selectedDate.split("-")[0], 10));
  const [viewMonth, setViewMonth] = useState(() => parseInt(selectedDate.split("-")[1], 10) - 1);

  useEffect(() => {
    try {
      const s = localStorage.getItem("nippo_shifts");
      if (s) setShiftData(migrate(JSON.parse(s)));
    } catch { /* 無視 */ }
  }, []);

  const cells1 = useMemo(() => buildCells(viewYear, viewMonth), [viewYear, viewMonth]);

  const save = useCallback((key: string, entry: ShiftEntry | undefined) => {
    setShiftData(prev => {
      const next = { ...prev };
      if (!entry) delete next[key];
      else next[key] = entry;
      try { localStorage.setItem("nippo_shifts", JSON.stringify(next)); } catch { /* 無視 */ }
      return next;
    });
  }, []);

  const stats1 = useMemo(() => statsOf(viewYear, viewMonth, shiftData), [shiftData, viewYear, viewMonth]);

  const sel = shiftData[selectedDate];

  const selectedLabel = useMemo(() => {
    const [y, m, d] = selectedDate.split("-").map(Number);
    return new Date(y, m - 1, d).toLocaleDateString("ja-JP", { month: "long", day: "numeric", weekday: "short" });
  }, [selectedDate]);

  const totalMin = useMemo(
    () => tasks.reduce((s, t) => s + Math.max(0, toMin(t.endTime) - toMin(t.startTime)), 0),
    [tasks]
  );

  const prev = () => viewMonth === 0  ? (setViewMonth(11), setViewYear(y => y - 1)) : setViewMonth(m => m - 1);
  const next = () => viewMonth === 11 ? (setViewMonth(0),  setViewYear(y => y + 1)) : setViewMonth(m => m + 1);
  const goToday = () => {
    const n = new Date();
    setViewYear(n.getFullYear()); setViewMonth(n.getMonth()); onDateChange(TODAY);
  };

  const workDays = stats1.work + stats1.shift;

  return (
    <div className="flex flex-col px-3 pb-6 select-none">

      {/* ── 見出し ── */}
      <div
        className="sticky top-0 z-10 flex items-center justify-between py-3 mb-2"
        style={{ background: "var(--color-paper)", borderBottom: "1px solid var(--color-border)" }}
      >
        <span className="font-bold text-[15px]" style={{ color: "var(--color-ink)" }}>シフト管理</span>
        {workDays > 0 && (
          <span className="text-xs font-semibold tabular-nums px-2 py-0.5 rounded-lg" style={{ background: "var(--accent-soft)", color: "var(--accent)" }}>
            {viewMonth + 1}月 {workDays}日
          </span>
        )}
      </div>

      {/* ── ナビ ── */}
      <div className="flex items-center justify-between mb-4">
        <button onClick={prev} className="w-7 h-7 rounded-lg flex items-center justify-center hover:opacity-70" style={{ color: "var(--color-muted)", background: "var(--color-subtle)" }}>
          <ChevronLeft />
        </button>
        <button onClick={goToday} className="text-[15px] font-bold hover:opacity-60 transition-opacity" style={{ color: "var(--color-ink)" }} title="今日へ">
          {viewYear}年{viewMonth + 1}月
        </button>
        <button onClick={next} className="w-7 h-7 rounded-lg flex items-center justify-center hover:opacity-70" style={{ color: "var(--color-muted)", background: "var(--color-subtle)" }}>
          <ChevronRight />
        </button>
      </div>

      {/* ── カレンダー ── */}
      <MonthGrid cells={cells1} selectedDate={selectedDate} shiftData={shiftData} today={TODAY} onSelect={onDateChange} />
      <MonthStats stats={stats1} label={`${viewMonth + 1}月`} />

      {/* ── 選択日の編集 ── */}
      <div className="mt-5 pt-5 border-t" style={{ borderColor: "var(--color-border)" }}>

        <p className="text-[13px] font-bold mb-3" style={{ color: "var(--color-ink)" }}>
          {selectedLabel}
        </p>

        {/* 種別チップ */}
        <div className="flex flex-wrap gap-1.5 mb-4">
          {(Object.entries(DAY_CONFIG) as [DayType, (typeof DAY_CONFIG)[DayType]][]).map(([type, cfg]) => {
            const active = sel?.type === type;
            return (
              <button
                key={type}
                onClick={() => save(selectedDate, active ? undefined : { ...sel, type })}
                className="text-[12px] px-3 py-1 rounded-lg font-semibold transition-all"
                style={{
                  background: active ? cfg.bg : "transparent",
                  color: active ? cfg.color : "var(--color-muted)",
                  border: `1.5px solid ${active ? cfg.color : "var(--color-border)"}`,
                }}
              >
                {cfg.label}
              </button>
            );
          })}
        </div>

        {sel && (
          <div className="space-y-3">

            {/* シフト時間（出勤・シフトのみ） */}
            {(sel.type === "work" || sel.type === "shift") && (
              <div className="rounded-xl p-3 space-y-2" style={{ background: "var(--color-subtle)" }}>
                <p className="text-[11px] font-semibold" style={{ color: "var(--color-muted)" }}>シフト時間</p>
                <div className="flex items-center gap-2">
                  <TimeInput
                    value={sel.start ?? "09:00"}
                    onChange={v => save(selectedDate, { ...sel, start: v })}
                  />
                  <span className="text-[13px] font-medium" style={{ color: "var(--color-muted)" }}>〜</span>
                  <TimeInput
                    value={sel.end ?? "18:00"}
                    onChange={v => save(selectedDate, { ...sel, end: v })}
                  />
                  {sel.start && sel.end && (
                    <span className="text-[11px] tabular-nums ml-auto" style={{ color: "var(--color-muted)" }}>
                      {fmtDuration(sel.start, sel.end)}
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* 実稼働時間（出勤・シフトのみ） */}
            {(sel.type === "work" || sel.type === "shift") && (
              <div className="rounded-xl p-3 space-y-2" style={{ background: "var(--color-subtle)" }}>
                <p className="text-[11px] font-semibold" style={{ color: "var(--color-muted)" }}>実稼働時間</p>
                <div className="flex items-center gap-2">
                  <TimeInput
                    value={sel.actualStart ?? ""}
                    placeholder="--:--"
                    onChange={v => save(selectedDate, { ...sel, actualStart: v })}
                  />
                  <span className="text-[13px] font-medium" style={{ color: "var(--color-muted)" }}>〜</span>
                  <TimeInput
                    value={sel.actualEnd ?? ""}
                    placeholder="--:--"
                    onChange={v => save(selectedDate, { ...sel, actualEnd: v })}
                  />
                  {sel.actualStart && sel.actualEnd && (
                    <span className="text-[11px] font-semibold tabular-nums ml-auto" style={{ color: "var(--accent)" }}>
                      {fmtDuration(sel.actualStart, sel.actualEnd)}
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* クリア */}
            <button
              onClick={() => save(selectedDate, undefined)}
              className="w-full text-[11px] py-1.5 rounded-lg transition-colors"
              style={{ color: "var(--color-muted)", border: "1px solid var(--color-border)" }}
            >
              クリア
            </button>
          </div>
        )}

        {!sel && (
          <p className="text-[11px]" style={{ color: "var(--color-muted)" }}>
            種別をクリックしてシフトを設定
          </p>
        )}
      </div>

      {/* ── 選択日のタスク合計 ── */}
      {tasks.length > 0 && (
        <div className="mt-4 pt-4 border-t" style={{ borderColor: "var(--color-border)" }}>
          <p className="text-[10px] font-semibold uppercase tracking-wider mb-1.5" style={{ color: "var(--color-muted)" }}>
            タスク記録
          </p>
          <p className="text-2xl font-bold tabular-nums" style={{ color: "var(--color-ink)" }}>
            {fmtTime(totalMin)}
          </p>
          <p className="text-[11px] mt-0.5" style={{ color: "var(--color-muted)" }}>{tasks.length} タスク</p>
        </div>
      )}
    </div>
  );
}

/* ── 1ヶ月分グリッド ── */
const CELL_H = 72;

function MonthGrid({ cells, selectedDate, shiftData, today, onSelect }: {
  cells: Array<{ day: number; dateKey: string } | null>;
  selectedDate: string;
  shiftData: ShiftData;
  today: string;
  onSelect: (d: string) => void;
}) {
  return (
    <>
      {/* 曜日 */}
      <div className="grid grid-cols-7 mb-1">
        {DAY_LABELS.map((l, i) => (
          <div key={l} className="text-center font-semibold py-1" style={{ fontSize: 11, color: i === 5 ? "#3B82F6" : i === 6 ? "#EF4444" : "var(--color-muted)" }}>
            {l}
          </div>
        ))}
      </div>

      {/* 日付グリッド */}
      <div className="grid grid-cols-7 gap-0.5">
        {cells.map((cell, i) => {
          if (!cell) return <div key={`e-${i}`} style={{ height: CELL_H }} />;

          const isSel   = cell.dateKey === selectedDate;
          const isToday = cell.dateKey === today;
          const entry   = shiftData[cell.dateKey];
          const cfg     = entry ? DAY_CONFIG[entry.type] : null;
          const col     = i % 7;
          const isSat   = col === 5;
          const isSun   = col === 6;

          const dateColor = isSel ? "white"
            : cfg   ? cfg.color
            : isSat ? "#3B82F6"
            : isSun ? "#EF4444"
            : "var(--color-ink)";

          /* シフト時間ラベル */
          const shiftLabel =
            entry?.start && entry?.end   ? `${fmtHour(entry.start)}〜${fmtHour(entry.end)}`
            : entry?.type === "off"       ? "休み"
            : entry?.type === "paid-leave"? "有給"
            : null;

          /* 実稼働ラベル */
          const actualLabel =
            entry?.actualStart && entry?.actualEnd
              ? fmtDuration(entry.actualStart, entry.actualEnd)
              : null;

          return (
            <div
              key={cell.dateKey}
              className="flex flex-col items-center justify-start rounded-xl cursor-pointer transition-all active:scale-95 pt-1.5 pb-1"
              style={{
                height: CELL_H,
                background: isSel ? "var(--accent)" : cfg ? cfg.bg : isToday ? "var(--accent-soft)" : "transparent",
                outline: isToday && !isSel ? "2px solid var(--accent)" : "none",
                outlineOffset: "-2px",
              }}
              onClick={() => onSelect(cell.dateKey)}
              title={cell.dateKey}
            >
              {/* 日付 */}
              <span
                className="tabular-nums leading-none"
                style={{ fontSize: 15, fontWeight: isToday || isSel ? 700 : 500, color: dateColor }}
              >
                {cell.day}
              </span>

              {/* シフト時間 */}
              {shiftLabel ? (
                <span
                  className="leading-none mt-1 tabular-nums text-center w-full px-0.5 truncate"
                  style={{ fontSize: 10, fontWeight: 600, color: isSel ? "rgba(255,255,255,0.9)" : cfg?.color ?? "var(--color-muted)" }}
                >
                  {shiftLabel}
                </span>
              ) : (
                <span style={{ height: 14 }} />
              )}

              {/* 実稼働時間 */}
              {actualLabel ? (
                <span
                  className="leading-none mt-0.5 tabular-nums"
                  style={{ fontSize: 9, fontWeight: 500, color: isSel ? "rgba(255,255,255,0.75)" : "var(--color-muted)" }}
                >
                  ▶{actualLabel}
                </span>
              ) : (
                <span style={{ height: 13 }} />
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}

/* ── 月の集計 ── */
function MonthStats({ stats, label }: { stats: Record<DayType, number>; label: string }) {
  const rows = (Object.entries(stats) as [DayType, number][]).filter(([, n]) => n > 0);
  if (!rows.length) return null;
  return (
    <div className="mt-2 space-y-1 px-0.5">
      {rows.map(([type, count]) => (
        <div key={type} className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full" style={{ background: DAY_CONFIG[type].color }} />
            <span className="text-[11px]" style={{ color: DAY_CONFIG[type].color }}>{DAY_CONFIG[type].label}</span>
          </div>
          <span className="text-[11px] font-semibold tabular-nums" style={{ color: "var(--color-ink)" }}>
            {label} {count}日
          </span>
        </div>
      ))}
    </div>
  );
}

/* ── 時間入力コンポーネント ── */
function TimeInput({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <input
      type="time"
      value={value}
      placeholder={placeholder}
      onChange={e => onChange(e.target.value)}
      className="flex-1 text-[12px] tabular-nums rounded-lg px-2 py-1.5 focus:outline-none focus:ring-2"
      style={{ background: "var(--color-paper)", color: "var(--color-ink)", border: "1px solid var(--color-border)", minWidth: 0 }}
    />
  );
}

function ChevronLeft() {
  return <svg width="11" height="11" viewBox="0 0 11 11" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M7 2L4 5.5 7 9" /></svg>;
}
function ChevronRight() {
  return <svg width="11" height="11" viewBox="0 0 11 11" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 2l3 3.5L4 9" /></svg>;
}

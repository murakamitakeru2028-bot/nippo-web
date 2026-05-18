"use client";

import { useMemo, useState } from "react";
import { TaskItem } from "@/app/page";
import { useCatColor } from "./Timeline";

const CATS = ["GN", "Back Office", "FC", "NA", "その他", "休憩"];

function toMin(t: string) {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
}

function fmtTime(min: number) {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return h > 0 ? (m > 0 ? `${h}h ${m}m` : `${h}h`) : `${m}m`;
}

type Props = { tasks: TaskItem[]; date: string; onDateChange: (d: string) => void };

export default function StatsPanel({ tasks, date, onDateChange }: Props) {
  const catColors = useCatColor();
  const [editingDate, setEditingDate] = useState(false);

  const { totalMin, workMin, catStats, weekday, month, day } = useMemo(() => {
    const totalMin = tasks.reduce((sum, t) => {
      return sum + Math.max(0, toMin(t.endTime) - toMin(t.startTime));
    }, 0);

    const workMin = tasks
      .filter((t) => t.category !== "休憩")
      .reduce((sum, t) => sum + Math.max(0, toMin(t.endTime) - toMin(t.startTime)), 0);

    const catStats = CATS.map((cat) => {
      const catTasks = tasks.filter((t) => t.category === cat);
      const min = catTasks.reduce(
        (sum, t) => sum + Math.max(0, toMin(t.endTime) - toMin(t.startTime)),
        0
      );
      return { cat, min, count: catTasks.length };
    }).filter((s) => s.min > 0);

    const d = new Date(date);
    const weekday = d.toLocaleDateString("ja-JP", { weekday: "short" });
    const month = d.getMonth() + 1;
    const day = d.getDate();

    return { totalMin, workMin, catStats, weekday, month, day };
  }, [tasks, date]);

  return (
    <div className="flex flex-col h-full px-5 pt-8 pb-6">
      {/* 日付（クリックで変更可） */}
      <div className="mb-8">
        <p className="text-[11px] font-medium mb-0.5" style={{ color: "var(--color-muted)" }}>
          {weekday}曜日
        </p>
        {editingDate ? (
          <input
            type="date"
            value={date}
            onChange={(e) => { onDateChange(e.target.value); setEditingDate(false); }}
            onBlur={() => setEditingDate(false)}
            autoFocus
            className="text-xl font-bold rounded-lg px-2 py-1 focus:outline-none focus:ring-2"
            style={{
              color: "var(--color-ink)",
              background: "var(--color-bg)",
              border: "1px solid var(--color-border)",
              width: "100%",
            }}
          />
        ) : (
          <button
            onClick={() => setEditingDate(true)}
            className="text-3xl font-bold tracking-tight leading-none text-left transition-opacity hover:opacity-60 cursor-pointer"
            style={{ color: "var(--color-ink)" }}
            title="クリックして日付を変更"
          >
            {month}/{day}
          </button>
        )}
      </div>

      {/* 合計時間 */}
      <div className="mb-7">
        <p className="text-[10px] font-semibold uppercase tracking-wider mb-2" style={{ color: "var(--color-muted)" }}>
          合計時間
        </p>
        <p className="text-2xl font-bold tabular-nums" style={{ color: "var(--color-ink)" }}>
          {tasks.length === 0 ? "—" : fmtTime(totalMin)}
        </p>
        {workMin !== totalMin && tasks.length > 0 && (
          <p className="text-[11px] mt-0.5" style={{ color: "var(--color-muted)" }}>
            稼働 {fmtTime(workMin)}
          </p>
        )}
      </div>

      {/* タスク数 */}
      <div className="mb-7">
        <p className="text-[10px] font-semibold uppercase tracking-wider mb-2" style={{ color: "var(--color-muted)" }}>
          タスク数
        </p>
        <p className="text-2xl font-bold tabular-nums" style={{ color: "var(--color-ink)" }}>
          {tasks.length === 0 ? "—" : tasks.length}
        </p>
      </div>

      {/* カテゴリ別内訳 */}
      {catStats.length > 0 && (
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-wider mb-3" style={{ color: "var(--color-muted)" }}>
            内訳
          </p>
          <div className="space-y-2.5">
            {catStats.map(({ cat, min }) => {
              const col = catColors[cat];
              const pct = totalMin > 0 ? (min / totalMin) * 100 : 0;
              return (
                <div key={cat}>
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-1.5">
                      <div
                        className="w-2 h-2 rounded-full flex-shrink-0"
                        style={{ background: col?.border ?? "var(--color-muted)" }}
                      />
                      <span className="text-[11px] font-medium" style={{ color: "var(--color-ink)" }}>
                        {cat}
                      </span>
                    </div>
                    <span className="text-[11px] tabular-nums" style={{ color: "var(--color-muted)" }}>
                      {fmtTime(min)}
                    </span>
                  </div>
                  {/* バー */}
                  <div className="h-1 rounded-full overflow-hidden" style={{ background: "var(--color-subtle)" }}>
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{ width: `${pct}%`, background: col?.border ?? "var(--color-muted)" }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tasks.length === 0 && (
        <p className="text-[11px]" style={{ color: "var(--color-muted)" }}>
          タイムラインをクリックして追加
        </p>
      )}
    </div>
  );
}

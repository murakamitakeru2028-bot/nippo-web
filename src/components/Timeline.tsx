"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { TaskItem } from "@/app/page";
import { useTheme } from "./ThemeProvider";

const HOUR_H = 90;
const T_START = 8;
const T_END = 21;
const LABEL_W = 48;
const SWIPE_THRESHOLD = 80;
const GAP = 3;
const TOTAL_H = (T_END - T_START) * HOUR_H;
const HOURS = Array.from({ length: T_END - T_START + 1 }, (_, i) => T_START + i);

type CatColor = { bg: string; border: string; text: string };

const CAT_LIGHT: Record<string, CatColor> = {
  "朝会":  { bg: "#E8EFFC", border: "#5B8FD6", text: "#2C5282" },
  "夕会":  { bg: "#FCF0E6", border: "#C9834A", text: "#7A4020" },
  "休憩":  { bg: "#E6F3F0", border: "#4BA99E", text: "#1A5C57" },
  "その他": { bg: "#EFEFEF", border: "#9BA3AF", text: "#4B5563" },
};

const CAT_DARK: Record<string, CatColor> = {
  "朝会":  { bg: "#1A2D4A", border: "#5B8FD6", text: "#A8C4E8" },
  "夕会":  { bg: "#3A1F0A", border: "#C9834A", text: "#EAC09A" },
  "休憩":  { bg: "#0D2E2B", border: "#4BA99E", text: "#90CEC8" },
  "その他": { bg: "#242428", border: "#8E9AAB", text: "#BEC4CC" },
};

// クライアント名用カラーパレット（文字列ハッシュで色を割り当て）
const CLIENT_PALETTE_LIGHT: CatColor[] = [
  { bg: "#EBE6F8", border: "#7B6CC4", text: "#3D2F80" },
  { bg: "#F8E6F2", border: "#B86BA0", text: "#6B2F5A" },
  { bg: "#F8F0E0", border: "#B8904A", text: "#6B5020" },
  { bg: "#E6F0E8", border: "#5E9E6B", text: "#2A5C34" },
  { bg: "#F8E6E6", border: "#B86B6B", text: "#6B2F2F" },
  { bg: "#E6EDF8", border: "#5B80C4", text: "#2A3F6B" },
];

const CLIENT_PALETTE_DARK: CatColor[] = [
  { bg: "#1E1432", border: "#7B6CC4", text: "#BEB4E0" },
  { bg: "#2E0E24", border: "#B86BA0", text: "#DEB4CC" },
  { bg: "#2A1A00", border: "#B8904A", text: "#DEBA90" },
  { bg: "#0C1E10", border: "#5E9E6B", text: "#9EC8A4" },
  { bg: "#2A0E0E", border: "#B86B6B", text: "#DEA8A8" },
  { bg: "#0E1826", border: "#5B80C4", text: "#9AB4DC" },
];

function strHash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

export function getCatColor(category: string, isDark: boolean): CatColor {
  const map = isDark ? CAT_DARK : CAT_LIGHT;
  if (map[category]) return map[category];
  if (!category) return isDark
    ? { bg: "#27272A", border: "#71717A", text: "#A1A1AA" }
    : { bg: "#F3F4F6", border: "#D1D5DB", text: "#6B7280" };
  const palette = isDark ? CLIENT_PALETTE_DARK : CLIENT_PALETTE_LIGHT;
  return palette[strHash(category) % palette.length];
}

export function useCatColor(): Record<string, CatColor> {
  const { isDark } = useTheme();
  return isDark ? CAT_DARK : CAT_LIGHT;
}

export function useGetCatColor(): (cat: string) => CatColor {
  const { isDark } = useTheme();
  return useCallback((cat: string) => getCatColor(cat, isDark), [isDark]);
}

export const CAT_COLOR = CAT_LIGHT;

function toMin(t: string) {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
}
function toStr(min: number) {
  return `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
}

function computeLayout(tasks: TaskItem[]): Record<string, { col: number; cols: number }> {
  if (!tasks.length) return {};

  // toMin結果をキャッシュして繰り返し文字列パースを回避
  const mins: Record<string, { s: number; e: number }> = {};
  for (const t of tasks) mins[t.id] = { s: toMin(t.startTime), e: toMin(t.endTime) };

  const sorted = [...tasks].sort((a, b) => mins[a.id].s - mins[b.id].s);
  const colAssign: Record<string, number> = {};
  const colEnds: number[] = [];

  for (const task of sorted) {
    const { s, e } = mins[task.id];
    let placed = false;
    for (let c = 0; c < colEnds.length; c++) {
      if (colEnds[c] <= s) {
        colAssign[task.id] = c;
        colEnds[c] = e;
        placed = true;
        break;
      }
    }
    if (!placed) {
      colAssign[task.id] = colEnds.length;
      colEnds.push(e);
    }
  }

  const result: Record<string, { col: number; cols: number }> = {};
  for (const task of sorted) {
    const { s, e } = mins[task.id];
    let maxCol = 0;
    for (const other of sorted) {
      const om = mins[other.id];
      if (om.s < e && om.e > s) maxCol = Math.max(maxCol, colAssign[other.id]);
    }
    result[task.id] = { col: colAssign[task.id], cols: maxCol + 1 };
  }
  return result;
}

const FIXED_CATS = ["朝会", "夕会", "休憩", "その他"];

function stepTime(t: string, delta: number): string {
  const [h, m] = t.split(":").map(Number);
  const total = Math.max(0, Math.min(23 * 60 + 45, h * 60 + m + delta));
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

/* ドラッグの状態 */
type ActiveDrag =
  | { kind: "create-pending"; startY: number; startMin: number }
  | { kind: "create"; startMin: number; endMin: number }
  | { kind: "task-pending"; id: string; task: TaskItem; startX: number; startY: number }
  | { kind: "move"; id: string; durationMin: number; offsetPx: number; currentStartMin: number }
  | { kind: "swipe"; id: string; startX: number; offsetX: number };

type Props = {
  tasks: TaskItem[];
  date: string;
  onAdd: (task: TaskItem) => void;
  onUpdate: (id: string, updated: Partial<TaskItem>) => void;
  onRemove: (id: string) => void;
};

export default function Timeline({ tasks, date, onAdd, onUpdate, onRemove }: Props) {
  const [nowTop, setNowTop] = useState<number | null>(null);
  const { isDark } = useTheme();

  const [drag, setDrag] = useState<ActiveDrag | null>(null);
  const dragRef = useRef<ActiveDrag | null>(null);

  const [editingTask, setEditingTask] = useState<{ task: TaskItem; clientY: number } | null>(null);

  /* スワイプ削除アニメーション */
  const [snappingBackId, setSnappingBackId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const update = () => {
      const now = new Date();
      const min = now.getHours() * 60 + now.getMinutes() - T_START * 60;
      if (min >= 0 && min <= (T_END - T_START) * 60) setNowTop((min / 60) * HOUR_H);
    };
    update();
    const id = setInterval(update, 30000);
    return () => clearInterval(id);
  }, []);

  const layout = useMemo(() => computeLayout(tasks), [tasks]);

  const getMinFromY = useCallback((clientY: number) => {
    if (!containerRef.current) return T_START * 60;
    const rect = containerRef.current.getBoundingClientRect();
    const raw = ((clientY - rect.top) / HOUR_H) * 60 + T_START * 60;
    return Math.round(Math.max(T_START * 60, Math.min(T_END * 60, raw)) / 15) * 15;
  }, []);

  /* 空白エリア → 新規タスク作成 */
  const handleBgMouseDown = useCallback((e: React.MouseEvent) => {
    if (e.button !== 0) return;
    e.preventDefault();
    const startMin = getMinFromY(e.clientY);
    const d: ActiveDrag = { kind: "create-pending", startY: e.clientY, startMin };
    dragRef.current = d;
    setDrag(d);
  }, [getMinFromY]);

  /* タスクブロック → 移動 or スワイプ削除（方向で判定） */
  const handleTaskMouseDown = useCallback((e: React.MouseEvent, task: TaskItem) => {
    e.stopPropagation();
    if (e.button !== 0 || deletingId === task.id) return;
    e.preventDefault();
    const d: ActiveDrag = { kind: "task-pending", id: task.id, task, startX: e.clientX, startY: e.clientY };
    dragRef.current = d;
    setDrag(d);
  }, [deletingId]);

  /* グローバルマウスイベント */
  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      const d = dragRef.current;
      if (!d) return;

      if (d.kind === "create-pending") {
        if (Math.abs(e.clientY - d.startY) > 8) {
          const raw = getMinFromY(e.clientY);
          const next: ActiveDrag = { kind: "create", startMin: d.startMin, endMin: Math.max(raw, d.startMin + 15) };
          dragRef.current = next; setDrag(next);
        }
      } else if (d.kind === "create") {
        const raw = getMinFromY(e.clientY);
        const next: ActiveDrag = { ...d, endMin: Math.max(raw, d.startMin + 15) };
        dragRef.current = next; setDrag(next);

      } else if (d.kind === "task-pending") {
        const dx = e.clientX - d.startX;
        const dy = e.clientY - d.startY;
        if (Math.sqrt(dx * dx + dy * dy) < 5) return;

        if (Math.abs(dx) >= Math.abs(dy)) {
          /* 水平優先 → スワイプ削除 */
          const next: ActiveDrag = { kind: "swipe", id: d.id, startX: d.startX, offsetX: Math.max(0, dx) };
          dragRef.current = next; setDrag(next);
        } else {
          /* 垂直優先 → 移動 */
          const startMin = toMin(d.task.startTime);
          const durationMin = toMin(d.task.endTime) - startMin;
          const rect = containerRef.current?.getBoundingClientRect();
          if (!rect) return;
          const offsetPx = d.startY - (rect.top + ((startMin - T_START * 60) / 60) * HOUR_H);
          const next: ActiveDrag = { kind: "move", id: d.id, durationMin, offsetPx, currentStartMin: startMin };
          dragRef.current = next; setDrag(next);
        }

      } else if (d.kind === "move") {
        const rect = containerRef.current?.getBoundingClientRect();
        if (!rect) return;
        const rawMin = ((e.clientY - d.offsetPx - rect.top) / HOUR_H) * 60 + T_START * 60;
        const newStartMin = Math.round(Math.max(T_START * 60, Math.min(T_END * 60 - d.durationMin, rawMin)) / 15) * 15;
        const next: ActiveDrag = { ...d, currentStartMin: newStartMin };
        dragRef.current = next; setDrag(next);

      } else if (d.kind === "swipe") {
        const offsetX = Math.max(0, e.clientX - d.startX);
        const next: ActiveDrag = { ...d, offsetX };
        dragRef.current = next; setDrag(next);
      }
    };

    const onUp = () => {
      const d = dragRef.current;
      if (!d) return;
      dragRef.current = null;

      if (d.kind === "create-pending") {
        onAdd({ id: crypto.randomUUID(), startTime: toStr(d.startMin), endTime: toStr(Math.min(d.startMin + 60, T_END * 60)), category: "", content: "" });
        setDrag(null);
      } else if (d.kind === "create") {
        onAdd({ id: crypto.randomUUID(), startTime: toStr(d.startMin), endTime: toStr(Math.min(d.endMin, T_END * 60)), category: "", content: "" });
        setDrag(null);
      } else if (d.kind === "task-pending") {
        setEditingTask({ task: d.task, clientY: d.startY });
        setDrag(null);
      } else if (d.kind === "move") {
        onUpdate(d.id, { startTime: toStr(d.currentStartMin), endTime: toStr(d.currentStartMin + d.durationMin) });
        setDrag(null);
      } else if (d.kind === "swipe") {
        if (d.offsetX >= SWIPE_THRESHOLD) {
          /* 閾値超え → スライドアウトして削除 */
          setDeletingId(d.id);
          setDrag(null);
          setTimeout(() => { onRemove(d.id); setDeletingId(null); }, 250);
        } else {
          /* 閾値未満 → スナップバック */
          setSnappingBackId(d.id);
          setDrag(null);
          setTimeout(() => setSnappingBackId(null), 300);
        }
      }
    };

    document.addEventListener("mousemove", onMove);
    document.addEventListener("mouseup", onUp);
    return () => {
      document.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseup", onUp);
    };
  }, [onAdd, onUpdate, onRemove, getMinFromY]);

  const containerCursor =
    drag?.kind === "move" ? "grabbing" :
    drag?.kind === "create" ? "ns-resize" :
    "crosshair";

  const [y, m, d] = date.split("-").map(Number);
  const dateLabel = new Date(y, m - 1, d).toLocaleDateString("ja-JP", { month: "long", day: "numeric", weekday: "short" });
  const totalMin = tasks.reduce((s, t) => s + Math.max(0, toMin(t.endTime) - toMin(t.startTime)), 0);
  const totalH = Math.floor(totalMin / 60);
  const totalM = totalMin % 60;
  const totalLabel = totalMin > 0
    ? (totalH > 0 ? (totalM > 0 ? `${totalH}h${totalM}m` : `${totalH}h`) : `${totalM}m`)
    : null;

  return (
    <div className="relative" style={{ paddingLeft: LABEL_W + 32, paddingRight: 40 }}>

      {/* ── 見出し ── */}
      <div
        className="sticky top-0 z-30 flex items-center justify-between px-0 py-3 mb-1"
        style={{ background: "var(--color-paper)", borderBottom: "1px solid var(--color-border)" }}
      >
        <div className="flex items-center gap-2">
          <span className="font-bold text-[15px]" style={{ color: "var(--color-ink)" }}>{dateLabel}</span>
        </div>
        <div className="flex items-center gap-2">
          {totalLabel && (
            <span className="text-xs font-semibold tabular-nums px-2 py-0.5 rounded-lg" style={{ background: "var(--accent-soft)", color: "var(--accent)" }}>
              {totalLabel}
            </span>
          )}
          <span className="text-xs tabular-nums" style={{ color: "var(--color-muted)" }}>
            {T_START}:00 – {T_END}:00
          </span>
        </div>
      </div>

      <div style={{ height: 24 }} />
      <div
        ref={containerRef}
        className="relative"
        style={{ height: TOTAL_H, cursor: containerCursor, userSelect: "none" }}
        onMouseDown={handleBgMouseDown}
      >
        {/* 時刻ラベル + グリッド線 */}
        {HOURS.map((h) => {
          const top = (h - T_START) * HOUR_H;
          return (
            <div key={h} className="absolute left-0 right-0 pointer-events-none" style={{ top }}>
              <span
                className="absolute text-xs tabular-nums select-none"
                style={{ left: -LABEL_W, width: LABEL_W - 8, textAlign: "right", top: -9, color: "var(--color-muted)", fontSize: 11 }}
              >
                {h}:00
              </span>
              <div style={{ height: 1, background: "var(--color-border)" }} />
            </div>
          );
        })}

        {/* 30分補助線 */}
        {HOURS.slice(0, -1).map((h) => (
          <div
            key={`${h}h`}
            className="absolute left-0 right-0 pointer-events-none"
            style={{
              top: (h - T_START) * HOUR_H + HOUR_H / 2,
              height: 1,
              background: isDark ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.04)",
            }}
          />
        ))}

        {/* 現在時刻ライン */}
        {nowTop !== null && (
          <div className="absolute left-0 right-0 pointer-events-none" style={{ top: nowTop, zIndex: 20 }}>
            <div style={{ height: 2, background: "#EF4444" }}>
              <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#EF4444", position: "absolute", top: -3, left: -4 }} />
            </div>
          </div>
        )}

        {/* タスクがないときのヒント */}
        {tasks.length === 0 && drag === null && (
          <div
            className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none gap-2"
            style={{ top: HOUR_H * 2 }}
          >
            <div
              className="w-10 h-10 rounded-2xl flex items-center justify-center"
              style={{ background: isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.04)" }}
            >
              <DragHintIcon />
            </div>
            <p className="text-[11px] text-center leading-relaxed" style={{ color: "var(--color-muted)" }}>
              ドラッグで新規作成<br />右パネルからも追加できます
            </p>
          </div>
        )}

        {/* 新規作成ドラッグ中ゴーストブロック */}
        {drag?.kind === "create" && (
          <div
            className="absolute rounded-xl pointer-events-none"
            style={{
              top: ((drag.startMin - T_START * 60) / 60) * HOUR_H + 1,
              height: Math.max(((drag.endMin - drag.startMin) / 60) * HOUR_H - 2, 14),
              left: 3, right: 3,
              background: "var(--accent-soft)",
              border: "2px dashed var(--accent)",
              zIndex: 10,
            }}
          />
        )}

        {/* タスクブロック */}
        {tasks.map((task) => {
          const moveDrag = drag?.kind === "move" && drag.id === task.id ? drag : null;
          const swipeDrag = drag?.kind === "swipe" && drag.id === task.id ? drag : null;
          const isDeleting = deletingId === task.id;
          const isSnapping = snappingBackId === task.id;
          const startMin = moveDrag ? moveDrag.currentStartMin : toMin(task.startTime);
          const endMin = moveDrag ? moveDrag.currentStartMin + moveDrag.durationMin : toMin(task.endTime);
          if (startMin >= T_END * 60 || endMin <= T_START * 60) return null;

          const clampedStart = Math.max(startMin, T_START * 60);
          const clampedEnd = Math.max(endMin, clampedStart + 15);
          const top = ((clampedStart - T_START * 60) / 60) * HOUR_H;
          const height = Math.max(((clampedEnd - clampedStart) / 60) * HOUR_H, 22);

          const { col, cols } = layout[task.id] ?? { col: 0, cols: 1 };
          const widthPct = (1 / cols) * 100;
          const leftPct = (col / cols) * 100;
          const color = getCatColor(task.category, isDark);

          /* スワイプ量の計算 */
          const swipeOffsetX = isDeleting ? 500 : (swipeDrag?.offsetX ?? 0);
          const hasSwipeAnim = isDeleting || isSnapping;
          const pastThreshold = swipeOffsetX >= SWIPE_THRESHOLD;

          const blockStyle = `calc(${leftPct}% + ${GAP}px)`;
          const blockWidth = `calc(${widthPct}% - ${GAP * 2}px)`;

          return (
            <div key={task.id}>
              {/* スワイプ削除用の赤いグラデーション背景（右から広がる） */}
              {(swipeDrag || isSnapping) && (
                <div
                  className="absolute rounded-xl flex items-center justify-end pointer-events-none overflow-hidden"
                  style={{
                    top: top + 1, height: height - 2,
                    left: blockStyle,
                    width: isSnapping ? 0 : (swipeDrag?.offsetX ?? 0),
                    background: `linear-gradient(to right, transparent 0%, ${pastThreshold ? "#DC2626" : "#EF4444"} 100%)`,
                    transition: isSnapping ? "width 0.25s ease" : "background 0.15s",
                    zIndex: 4,
                    paddingRight: 6,
                  }}
                >
                  <TrashIcon />
                </div>
              )}

              {/* タスクブロック本体 */}
              <div
                className="absolute rounded-xl overflow-hidden fade-up"
                style={{
                  top: top + 1, height: height - 2,
                  left: blockStyle, width: blockWidth,
                  background: color.bg,
                  borderLeft: `3px solid ${color.border}`,
                  boxShadow: moveDrag
                    ? "0 8px 24px rgba(0,0,0,0.14)"
                    : "0 1px 4px rgba(50,60,110,0.08)",
                  cursor: moveDrag ? "grabbing" : "grab",
                  zIndex: moveDrag ? 30 : 5,
                  transform: swipeOffsetX > 0 ? `translateX(${swipeOffsetX}px)` : undefined,
                  transition: hasSwipeAnim ? "transform 0.25s ease" : undefined,
                }}
                onMouseDown={(e) => handleTaskMouseDown(e, task)}
              >
                <div className="px-1.5 py-0.5 h-full overflow-hidden">
                  <p className="text-xs font-semibold truncate" style={{ color: color.text, lineHeight: 1.4 }}>
                    {task.category && task.content
                      ? `${task.category} / ${task.content}`
                      : task.category || task.content || "—"}
                  </p>
                  {height > 32 && (
                    <p className="text-xs truncate" style={{ color: color.border, opacity: 0.7, fontSize: 10 }}>
                      {moveDrag
                        ? `${toStr(moveDrag.currentStartMin)}–${toStr(moveDrag.currentStartMin + moveDrag.durationMin)}`
                        : `${task.startTime}–${task.endTime}`}
                    </p>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* ── タスク編集ポップオーバー ── */}
      {editingTask && (
        <TaskEditPopover
          task={editingTask.task}
          clientY={editingTask.clientY}
          isDark={isDark}
          onSave={(updated) => { onUpdate(editingTask.task.id, updated); setEditingTask(null); }}
          onClose={() => setEditingTask(null)}
        />
      )}
    </div>
  );
}


function DragHintIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="var(--color-muted)" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 3v12M3 9h12" />
    </svg>
  );
}

/* ── タスク編集ポップオーバー ── */
type EditForm = { startTime: string; endTime: string; category: string; content: string };

function TaskEditPopover({ task, clientY, isDark, onSave, onClose }: {
  task: TaskItem;
  clientY: number;
  isDark: boolean;
  onSave: (f: EditForm) => void;
  onClose: () => void;
}) {
  const [form, setForm] = useState<EditForm>({
    startTime: task.startTime,
    endTime: task.endTime,
    category: task.category,
    content: task.content,
  });

  const popH = 248;
  const top = Math.min(Math.max(clientY - popH / 2, 8), (typeof window !== "undefined" ? window.innerHeight : 800) - popH - 8);

  const dur = (() => {
    const diff = (form.endTime.split(":").map(Number).reduce((a, b, i) => a + b * (i === 0 ? 60 : 1), 0))
               - (form.startTime.split(":").map(Number).reduce((a, b, i) => a + b * (i === 0 ? 60 : 1), 0));
    if (diff <= 0) return "";
    const h = Math.floor(diff / 60), m = diff % 60;
    return h > 0 ? (m > 0 ? `${h}h${m}m` : `${h}h`) : `${m}m`;
  })();

  return (
    <>
      <div className="fixed inset-0 z-40" onClick={onClose} />
      <div
        className="fixed z-50 rounded-2xl overflow-hidden"
        style={{
          top,
          right: 16,
          width: 268,
          background: "var(--color-paper)",
          border: "1px solid var(--color-border)",
          boxShadow: "0 8px 32px rgba(0,0,0,0.18)",
        }}
      >
        {/* 時間 */}
        <div className="px-4 pt-4 pb-3 flex items-center gap-2 border-b" style={{ borderColor: "var(--color-border)" }}>
          <PopTimeInput value={form.startTime} onChange={v => setForm(f => ({ ...f, startTime: v }))} />
          <span className="text-xs" style={{ color: "var(--color-muted)" }}>–</span>
          <PopTimeInput value={form.endTime} onChange={v => setForm(f => ({ ...f, endTime: v }))} />
          {dur && (
            <span className="ml-auto text-xs font-medium tabular-nums px-2 py-0.5 rounded-lg flex-shrink-0"
              style={{ background: "var(--color-subtle)", color: "var(--color-muted)" }}>
              {dur}
            </span>
          )}
        </div>

        {/* カテゴリ */}
        <div className="px-4 py-3 flex flex-wrap gap-1.5 border-b" style={{ borderColor: "var(--color-border)" }}>
          {FIXED_CATS.map(cat => {
            const col = getCatColor(cat, isDark);
            const sel = form.category === cat;
            return (
              <button
                key={cat}
                onClick={() => setForm(f => ({ ...f, category: f.category === cat ? "" : cat }))}
                className="text-xs px-3 py-1 rounded-full font-medium transition-all"
                style={{
                  background: sel ? col.bg : "var(--color-subtle)",
                  color: sel ? col.text : "var(--color-muted)",
                  border: `1px solid ${sel ? col.border : "transparent"}`,
                }}
              >
                {cat}
              </button>
            );
          })}
          <input
            type="text"
            value={FIXED_CATS.includes(form.category) ? "" : form.category}
            onChange={e => setForm(f => ({ ...f, category: e.target.value }))}
            placeholder="+ クライアント"
            className="text-xs rounded-full px-3 py-1 focus:outline-none font-medium"
            style={{
              background: (!FIXED_CATS.includes(form.category) && form.category)
                ? getCatColor(form.category, isDark).bg : "var(--color-subtle)",
              color: (!FIXED_CATS.includes(form.category) && form.category)
                ? getCatColor(form.category, isDark).text : "var(--color-muted)",
              border: `1px solid ${(!FIXED_CATS.includes(form.category) && form.category)
                ? getCatColor(form.category, isDark).border : "transparent"}`,
              width: 100,
            }}
          />
        </div>

        {/* 内容 */}
        <div className="px-4 py-3 border-b" style={{ borderColor: "var(--color-border)" }}>
          <input
            type="text"
            autoFocus
            value={form.content}
            onChange={e => setForm(f => ({ ...f, content: e.target.value }))}
            onKeyDown={e => { if (e.key === "Enter") onSave(form); if (e.key === "Escape") onClose(); }}
            placeholder="作業内容..."
            className="w-full text-sm focus:outline-none bg-transparent"
            style={{ color: "var(--color-ink)" }}
          />
        </div>

        {/* ボタン */}
        <div className="px-4 py-3 flex justify-end gap-2">
          <button
            onClick={onClose}
            className="text-xs px-3 py-1.5 rounded-lg font-medium"
            style={{ background: "var(--color-subtle)", color: "var(--color-muted)" }}
          >
            キャンセル
          </button>
          <button
            onClick={() => onSave(form)}
            className="text-xs px-4 py-1.5 rounded-lg font-semibold text-white"
            style={{ background: "var(--accent)" }}
          >
            保存
          </button>
        </div>
      </div>
    </>
  );
}

function PopTimeInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [hov, setHov] = useState(false);
  return (
    <div className="inline-flex items-stretch rounded-lg overflow-hidden flex-shrink-0"
      style={{ border: "1px solid var(--color-border)", background: "var(--color-bg)" }}>
      <button
        type="button"
        onClick={() => onChange(stepTime(value, -15))}
        onMouseEnter={() => setHov(true)} onMouseLeave={() => setHov(false)}
        className="w-6 flex items-center justify-center transition-colors"
        style={{ color: "var(--color-muted)", background: hov ? "var(--color-subtle)" : "transparent" }}
      >
        <svg width="10" height="6" viewBox="0 0 10 6" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M1 5L5 1l4 4" /></svg>
      </button>
      <div className="w-px self-stretch" style={{ background: "var(--color-border)" }} />
      <input
        type="time"
        value={value}
        onChange={e => onChange(e.target.value)}
        className="text-xs font-semibold tabular-nums text-center focus:outline-none bg-transparent w-[58px] py-1 time-no-icon"
        style={{ color: "var(--color-ink)" }}
      />
      <div className="w-px self-stretch" style={{ background: "var(--color-border)" }} />
      <button
        type="button"
        onClick={() => onChange(stepTime(value, 15))}
        onMouseEnter={() => setHov(true)} onMouseLeave={() => setHov(false)}
        className="w-6 flex items-center justify-center transition-colors"
        style={{ color: "var(--color-muted)", background: hov ? "var(--color-subtle)" : "transparent" }}
      >
        <svg width="10" height="6" viewBox="0 0 10 6" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M1 1l4 4 4-4" /></svg>
      </button>
    </div>
  );
}

function TrashIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 4h12" />
      <path d="M5 4V3a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v1" />
      <path d="M13 4l-.867 9.143A2 2 0 0 1 10.14 15H5.86a2 2 0 0 1-1.993-1.857L3 4" />
      <path d="M6.5 7v5M9.5 7v5" />
    </svg>
  );
}

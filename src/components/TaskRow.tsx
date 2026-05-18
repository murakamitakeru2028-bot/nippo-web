"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { TaskItem } from "@/app/page";

type Props = {
  task: TaskItem;
  onUpdate: (id: string, updated: Partial<TaskItem>) => void;
  onRemove: (id: string) => void;
  removable: boolean;
};

export const CATEGORIES: { label: string; color: string; bg: string }[] = [
  { label: "GN",          color: "#007AFF", bg: "rgba(0,122,255,0.1)" },
  { label: "Back Office", color: "#AF52DE", bg: "rgba(175,82,222,0.1)" },
  { label: "FC",          color: "#FF9500", bg: "rgba(255,149,0,0.1)" },
  { label: "NA",          color: "#34C759", bg: "rgba(52,199,89,0.1)" },
  { label: "その他",      color: "#8E8E93", bg: "rgba(142,142,147,0.1)" },
  { label: "休憩",        color: "#5AC8FA", bg: "rgba(90,200,250,0.1)" },
];

export default function TaskRow({ task, onUpdate, onRemove, removable }: Props) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: task.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  };

  const cat = CATEGORIES.find((c) => c.label === task.category);

  return (
    <div
      ref={setNodeRef}
      style={{ ...style, borderColor: "var(--apple-separator)" }}
      className="task-row-enter flex items-center gap-2 bg-white rounded-xl px-3 py-2.5 shadow-sm border"
    >
      {/* ドラッグハンドル */}
      <button
        {...attributes}
        {...listeners}
        className="flex-shrink-0 cursor-grab active:cursor-grabbing p-1 rounded-md touch-none"
        style={{ color: "var(--apple-separator)" }}
        aria-label="ドラッグして並び替え"
      >
        <DragIcon />
      </button>

      {/* 時間 */}
      <div className="flex items-center gap-1 flex-shrink-0">
        <input
          type="time"
          value={task.startTime}
          onChange={(e) => onUpdate(task.id, { startTime: e.target.value })}
          className="w-24 text-sm rounded-lg px-2 py-1.5 focus:outline-none focus:ring-2 border-0 bg-[#F2F2F7]"
          style={{ color: "var(--apple-label)" }}
        />
        <span className="text-xs" style={{ color: "var(--apple-secondary)" }}>〜</span>
        <input
          type="time"
          value={task.endTime}
          onChange={(e) => onUpdate(task.id, { endTime: e.target.value })}
          className="w-24 text-sm rounded-lg px-2 py-1.5 focus:outline-none focus:ring-2 border-0 bg-[#F2F2F7]"
          style={{ color: "var(--apple-label)" }}
        />
      </div>

      {/* カテゴリバッジ */}
      <select
        value={task.category}
        onChange={(e) => onUpdate(task.id, { category: e.target.value })}
        className="flex-shrink-0 text-xs font-medium rounded-full px-2.5 py-1 border-0 focus:outline-none focus:ring-2 cursor-pointer appearance-none"
        style={{
          color: cat?.color ?? "var(--apple-secondary)",
          background: cat?.bg ?? "rgba(142,142,147,0.1)",
          minWidth: "80px",
        }}
      >
        <option value="">カテゴリ</option>
        {CATEGORIES.map((c) => (
          <option key={c.label} value={c.label}>{c.label}</option>
        ))}
      </select>

      {/* 内容 */}
      <input
        type="text"
        value={task.content}
        onChange={(e) => onUpdate(task.id, { content: e.target.value })}
        placeholder="作業内容"
        className="flex-1 min-w-0 text-sm rounded-lg px-2 py-1.5 focus:outline-none focus:ring-2 border-0 bg-[#F2F2F7]"
        style={{ color: "var(--apple-label)" }}
      />

      {/* 削除ボタン */}
      <button
        onClick={() => onRemove(task.id)}
        disabled={!removable}
        className="flex-shrink-0 w-6 h-6 flex items-center justify-center rounded-full transition-all disabled:opacity-20"
        style={{ background: "var(--apple-destructive)", color: "white" }}
        aria-label="削除"
      >
        <span className="text-xs font-bold leading-none">×</span>
      </button>
    </div>
  );
}

function DragIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor">
      <circle cx="4" cy="3" r="1.2" />
      <circle cx="4" cy="7" r="1.2" />
      <circle cx="4" cy="11" r="1.2" />
      <circle cx="10" cy="3" r="1.2" />
      <circle cx="10" cy="7" r="1.2" />
      <circle cx="10" cy="11" r="1.2" />
    </svg>
  );
}

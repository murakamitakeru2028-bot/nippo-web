"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { TaskItem } from "@/app/page";
import { useGetCatColor } from "./Timeline";

const FIXED_CATS = ["朝会", "夕会", "休憩", "その他"];
const CLIENT_HISTORY_KEY = "nippo_client_history";
const HISTORY_MAX = 8;

function loadHistory(): string[] {
  if (typeof window === "undefined") return [];
  try { return JSON.parse(localStorage.getItem(CLIENT_HISTORY_KEY) ?? "[]"); }
  catch { return []; }
}

function saveHistory(name: string): void {
  if (typeof window === "undefined" || !name.trim()) return;
  try {
    const prev = loadHistory();
    const next = [name, ...prev.filter(h => h !== name)].slice(0, HISTORY_MAX);
    localStorage.setItem(CLIENT_HISTORY_KEY, JSON.stringify(next));
  } catch {}
}

function addMin(t: string, m: number): string {
  const [h, mn] = t.split(":").map(Number);
  const total = h * 60 + mn + m;
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

function fmtDuration(start: string, end: string): string {
  const [sh, sm] = start.split(":").map(Number);
  const [eh, em] = end.split(":").map(Number);
  const min = (eh * 60 + em) - (sh * 60 + sm);
  if (min <= 0) return "";
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (h > 0 && m > 0) return `${h}h${m}m`;
  if (h > 0) return `${h}h`;
  return `${m}m`;
}

type CatColor = { bg: string; border: string; text: string };

type Props = {
  tasks: TaskItem[];
  onAdd: (task: TaskItem) => void;
  onUpdate: (id: string, updated: Partial<TaskItem>) => void;
  onRemove: (id: string) => void;
  reflection: string;
  onReflectionChange: (v: string) => void;
};

type AddForm = { startTime: string; endTime: string; category: string; content: string };
const BLANK: AddForm = { startTime: "09:00", endTime: "09:30", category: "", content: "" };

export default function TaskPanel({
  tasks, onAdd, onUpdate, onRemove,
  reflection, onReflectionChange,
}: Props) {
  const [form, setForm] = useState<AddForm>(BLANK);
  const [focused, setFocused] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<AddForm>(BLANK);
  const getColor = useGetCatColor();

  const handleAdd = () => {
    if (!form.content.trim() && !form.category) return;
    onAdd({ ...form, id: crypto.randomUUID() });
    if (form.category && !FIXED_CATS.includes(form.category)) saveHistory(form.category);
    setForm(f => ({ ...f, startTime: f.endTime, endTime: addMin(f.endTime, 30), content: "", category: "" }));
  };

  const startEdit = (task: TaskItem) => {
    setEditingId(task.id);
    setEditForm({ startTime: task.startTime, endTime: task.endTime, category: task.category, content: task.content });
  };

  const commitEdit = () => {
    if (editingId) {
      onUpdate(editingId, editForm);
      if (editForm.category && !FIXED_CATS.includes(editForm.category)) saveHistory(editForm.category);
    }
    setEditingId(null);
  };

  const sortedTasks = useMemo(
    () => [...tasks].sort((a, b) => a.startTime.localeCompare(b.startTime)),
    [tasks]
  );

  const dur = fmtDuration(form.startTime, form.endTime);

  return (
    <div className="flex flex-col h-full">

      {/* ── 見出し ── */}
      <div
        className="flex-shrink-0 flex items-center justify-between px-5 py-3"
        style={{ borderBottom: "1px solid var(--color-border)" }}
      >
        <span className="font-bold text-[15px]" style={{ color: "var(--color-ink)" }}>タスクを追加</span>
        {tasks.length > 0 && (
          <span className="text-xs font-semibold tabular-nums px-2 py-0.5 rounded-lg" style={{ background: "var(--accent-soft)", color: "var(--accent)" }}>
            {tasks.length}件
          </span>
        )}
      </div>

      {/* ── タスク追加フォーム ── */}
      <div className="px-5 pt-5 pb-5 border-b flex-shrink-0" style={{ borderColor: "var(--color-border)" }}>

        {/* 時間 */}
        <div className="flex items-center gap-2 mb-4">
          <TimeInput
            value={form.startTime}
            onChange={(v) => setForm(f => ({ ...f, startTime: v }))}
          />
          <span style={{ color: "var(--color-muted)", fontSize: 13 }}>–</span>
          <TimeInput
            value={form.endTime}
            onChange={(v) => setForm(f => ({ ...f, endTime: v }))}
          />
          {dur && (
            <span
              className="text-xs tabular-nums font-medium px-2 py-0.5 rounded-lg"
              style={{ background: "var(--color-subtle)", color: "var(--color-muted)" }}
            >
              {dur}
            </span>
          )}
        </div>

        {/* カテゴリ */}
        <div className="mb-4">
          <CategorySelector
            value={form.category}
            onChange={(cat) => setForm(f => ({ ...f, category: cat }))}
            getColor={getColor}
          />
        </div>

        {/* 作業内容＋追加ボタン */}
        <div
          className="rounded-2xl transition-all"
          style={{
            background: "var(--color-subtle)",
            outline: focused ? "2px solid var(--accent)" : "2px solid transparent",
          }}
        >
          <input
            type="text"
            value={form.content}
            onChange={(e) => setForm(f => ({ ...f, content: e.target.value }))}
            onKeyDown={(e) => e.key === "Enter" && handleAdd()}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            placeholder="作業内容を入力..."
            className="w-full bg-transparent focus:outline-none px-4 pt-4 pb-2"
            style={{ color: "var(--color-ink)", fontSize: 15 }}
          />
          <div className="flex items-center justify-end px-4 pb-3">
            <button
              onClick={handleAdd}
              disabled={!form.content.trim() && !form.category}
              className="h-8 px-4 rounded-xl text-sm font-semibold text-white transition-all active:scale-95 disabled:opacity-30"
              style={{ background: "var(--accent)" }}
            >
              追加
            </button>
          </div>
        </div>
      </div>

      {/* ── タスク一覧 ── */}
      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-2">
        <p className="text-xs font-semibold uppercase tracking-wider mb-3 px-1" style={{ color: "var(--color-muted)" }}>
          タスク一覧{tasks.length > 0 && <span className="ml-1 font-normal normal-case">({tasks.length}件)</span>}
        </p>

        {sortedTasks.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 gap-3">
            <div className="w-12 h-12 rounded-2xl flex items-center justify-center" style={{ background: "var(--color-subtle)" }}>
              <TaskEmptyIcon />
            </div>
            <p className="text-sm text-center leading-relaxed" style={{ color: "var(--color-muted)" }}>
              タイムラインをドラッグ<br />またはフォームから追加
            </p>
          </div>
        ) : (
          sortedTasks.map((task) => (
            <TaskRow
              key={task.id}
              task={task}
              isEditing={editingId === task.id}
              editForm={editForm}
              onEditFormChange={setEditForm}
              onStartEdit={() => startEdit(task)}
              onCommitEdit={commitEdit}
              onCancelEdit={() => setEditingId(null)}
              onRemove={() => onRemove(task.id)}
              getColor={getColor}
            />
          ))
        )}
      </div>

      {/* ── 振り返り ── */}
      <div className="px-5 py-4 border-t flex-shrink-0" style={{ borderColor: "var(--color-border)" }}>
        <p className="text-xs font-semibold uppercase tracking-wider mb-2.5" style={{ color: "var(--color-muted)" }}>
          振り返り
        </p>
        <textarea
          value={reflection}
          onChange={(e) => onReflectionChange(e.target.value)}
          placeholder="今日の振り返りを入力..."
          rows={3}
          maxLength={500}
          className="w-full text-sm rounded-xl px-4 py-3 resize-none focus:outline-none focus:ring-2"
          style={{
            background: "var(--color-bg)",
            color: "var(--color-ink)",
            border: "1px solid var(--color-border)",
          }}
        />
        <p className="text-right text-xs mt-1" style={{ color: "var(--color-muted)" }}>
          {reflection.length}/500
        </p>
      </div>
    </div>
  );
}

/* ── カテゴリ選択 ── */
function CategorySelector({
  value,
  onChange,
  getColor,
}: {
  value: string;
  onChange: (cat: string) => void;
  getColor: (cat: string) => CatColor;
}) {
  const [clientInput, setClientInput] = useState(() =>
    FIXED_CATS.includes(value) || value === "" ? "" : value
  );
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [showSugg, setShowSugg] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (FIXED_CATS.includes(value) || value === "") setClientInput("");
  }, [value]);

  const isClient = value !== "" && !FIXED_CATS.includes(value);
  const clientColor = isClient ? getColor(value) : null;

  const handleFixed = (cat: string) => {
    setClientInput("");
    onChange(value === cat ? "" : cat);
  };

  const handleClientChange = (v: string) => {
    setClientInput(v);
    onChange(v);
    const h = loadHistory();
    setSuggestions(v ? h.filter(s => s.toLowerCase().includes(v.toLowerCase())) : h.slice(0, 5));
  };

  const selectSugg = (s: string) => {
    setClientInput(s);
    onChange(s);
    setShowSugg(false);
  };

  return (
    <div className="flex items-center gap-2 flex-wrap">
      {FIXED_CATS.map((cat) => {
        const col = getColor(cat);
        const sel = value === cat;
        return (
          <button
            key={cat}
            onClick={() => handleFixed(cat)}
            className="text-xs px-3 py-1.5 rounded-full transition-all leading-none flex-shrink-0 font-medium"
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

      <div className="relative flex-shrink-0" style={{ minWidth: 110 }}>
        <input
          ref={inputRef}
          type="text"
          value={clientInput}
          onChange={(e) => handleClientChange(e.target.value)}
          onFocus={() => {
            const h = loadHistory();
            setSuggestions(clientInput ? h.filter(s => s.toLowerCase().includes(clientInput.toLowerCase())) : h.slice(0, 5));
            setShowSugg(true);
          }}
          onBlur={() => setTimeout(() => setShowSugg(false), 150)}
          placeholder="+ クライアント"
          className="text-xs rounded-full px-3 py-1.5 focus:outline-none transition-all w-full font-medium"
          style={{
            background: clientColor ? clientColor.bg : "var(--color-subtle)",
            color: clientColor ? clientColor.text : "var(--color-muted)",
            border: `1px solid ${clientColor ? clientColor.border : "transparent"}`,
          }}
        />
        {showSugg && suggestions.length > 0 && (
          <div
            className="absolute top-full left-0 mt-2 rounded-xl overflow-hidden z-50"
            style={{
              minWidth: 160,
              background: "var(--color-paper)",
              border: "1px solid var(--color-border)",
              boxShadow: "0 4px 16px rgba(0,0,0,0.1)",
            }}
          >
            {suggestions.map((s) => (
              <button
                key={s}
                onMouseDown={() => selectSugg(s)}
                className="w-full text-left px-4 py-2.5 text-sm transition-colors"
                style={{ color: "var(--color-ink)" }}
                onMouseEnter={(e) => (e.currentTarget.style.background = "var(--color-subtle)")}
                onMouseLeave={(e) => (e.currentTarget.style.background = "")}
              >
                {s}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* ── タスクカード ── */
function TaskRow({
  task, isEditing, editForm, onEditFormChange,
  onStartEdit, onCommitEdit, onCancelEdit, onRemove, getColor,
}: {
  task: TaskItem;
  isEditing: boolean;
  editForm: AddForm;
  onEditFormChange: (f: AddForm) => void;
  onStartEdit: () => void;
  onCommitEdit: () => void;
  onCancelEdit: () => void;
  onRemove: () => void;
  getColor: (cat: string) => CatColor;
}) {
  const [hovered, setHovered] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const color = getColor(task.category);
  const showActions = hovered || isEditing;
  const dur = fmtDuration(task.startTime, task.endTime);
  const editDur = fmtDuration(editForm.startTime, editForm.endTime);

  return (
    <div
      className="rounded-xl overflow-hidden transition-all"
      style={{
        border: `1px solid ${isEditing ? "var(--accent)" : hovered ? "var(--color-border)" : "var(--color-border)"}`,
        background: isEditing ? "rgba(99,102,241,0.03)" : "var(--color-subtle)",
        boxShadow: hovered && !isEditing ? "0 2px 8px rgba(0,0,0,0.06)" : "none",
        transition: "box-shadow 0.15s, border-color 0.15s",
        outline: isEditing ? "2px solid var(--accent)" : "none",
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div className="flex items-stretch">
        <div
          className="w-1 flex-shrink-0 rounded-l-xl"
          style={{ background: color?.border ?? "transparent", opacity: task.category ? 1 : 0 }}
        />

        <div
          className="flex items-center gap-3 px-3 py-3 flex-1 min-w-0 cursor-pointer"
          onClick={() => !isEditing && setExpanded(v => !v)}
        >
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-0.5 overflow-hidden">
              {task.category && (
                <span
                  className="text-xs font-medium px-2 py-0.5 rounded-full flex-shrink-0"
                  style={{ background: color.bg, color: color.text }}
                >
                  {task.category}
                </span>
              )}
              <div className="flex items-center gap-1.5 overflow-hidden flex-shrink-0">
                <span className="text-xs tabular-nums" style={{ color: "var(--color-muted)" }}>
                  {task.startTime}–{task.endTime}
                </span>
                {dur && (
                  <span className="text-xs tabular-nums font-medium px-1.5 py-0.5 rounded-md"
                    style={{ background: "var(--color-bg)", color: "var(--color-muted)" }}>
                    {dur}
                  </span>
                )}
              </div>
            </div>
            {task.content && (
              <p
                className="text-sm font-medium leading-snug"
                style={{
                  color: "var(--color-ink)",
                  overflow: expanded ? "visible" : "hidden",
                  whiteSpace: expanded ? "normal" : "nowrap",
                  textOverflow: expanded ? "clip" : "ellipsis",
                }}
              >
                {task.content}
              </p>
            )}
          </div>

          <div
            className="flex items-center gap-1 flex-shrink-0 transition-all"
            style={{ opacity: showActions ? 1 : 0, pointerEvents: showActions ? "auto" : "none" }}
            onClick={e => e.stopPropagation()}
          >
            <button
              onClick={isEditing ? onCancelEdit : onStartEdit}
              className="w-7 h-7 flex items-center justify-center rounded-lg transition-colors"
              style={{
                background: isEditing ? "rgba(99,102,241,0.12)" : "var(--color-bg)",
                color: isEditing ? "var(--accent)" : "var(--color-muted)",
              }}
              title={isEditing ? "キャンセル" : "編集"}
            >
              {isEditing ? <XIcon /> : <PencilIcon />}
            </button>
            <button
              onClick={onRemove}
              className="w-7 h-7 flex items-center justify-center rounded-lg transition-colors"
              style={{ background: "var(--color-bg)", color: "var(--color-muted)" }}
              title="削除"
            >
              <XIcon />
            </button>
          </div>
        </div>
      </div>

      {/* インライン編集 */}
      {isEditing && (
        <div className="px-4 pb-4 border-t expand-down" style={{ borderColor: "rgba(99,102,241,0.15)" }}>
          <div className="flex items-center gap-2 mt-3 mb-3">
            <TimeInput
              value={editForm.startTime}
              onChange={(v) => onEditFormChange({ ...editForm, startTime: v })}
            />
            <span style={{ color: "var(--color-muted)", fontSize: 13 }}>–</span>
            <TimeInput
              value={editForm.endTime}
              onChange={(v) => onEditFormChange({ ...editForm, endTime: v })}
            />
            {editDur && (
              <span className="text-xs font-medium tabular-nums px-2 py-0.5 rounded-lg"
                style={{ background: "var(--color-bg)", color: "var(--color-muted)" }}>
                {editDur}
              </span>
            )}
          </div>

          <div className="mb-3">
            <CategorySelector
              value={editForm.category}
              onChange={(cat) => onEditFormChange({ ...editForm, category: cat })}
              getColor={getColor}
            />
          </div>

          <input
            type="text"
            value={editForm.content}
            onChange={(e) => onEditFormChange({ ...editForm, content: e.target.value })}
            onKeyDown={(e) => e.key === "Enter" && onCommitEdit()}
            autoFocus
            className="w-full text-sm rounded-xl px-4 py-2.5 focus:outline-none mb-3"
            style={{
              background: "var(--color-bg)",
              color: "var(--color-ink)",
              border: "1px solid var(--color-border)",
            }}
          />

          <button
            onClick={onCommitEdit}
            className="w-full py-2 rounded-xl text-sm font-semibold text-white"
            style={{ background: "var(--accent)" }}
          >
            保存
          </button>
        </div>
      )}
    </div>
  );
}

/* ── 共通パーツ ── */
function stepTime(t: string, delta: number): string {
  const [h, m] = t.split(":").map(Number);
  const total = Math.max(0, Math.min(23 * 60 + 45, h * 60 + m + delta));
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

function StepBtn({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  const [hov, setHov] = useState(false);
  return (
    <button
      type="button"
      onClick={onClick}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      className="flex-1 flex items-center justify-center transition-colors"
      style={{ color: hov ? "var(--color-ink)" : "var(--color-muted)", background: hov ? "var(--color-subtle)" : "transparent" }}
    >
      {children}
    </button>
  );
}

function TimeInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="inline-flex items-stretch rounded-xl overflow-hidden flex-shrink-0"
      style={{ border: "1px solid var(--color-border)", background: "var(--color-bg)" }}>
      <input
        type="time"
        value={value}
        onChange={e => onChange(e.target.value)}
        className="text-[13px] font-semibold tabular-nums text-center focus:outline-none bg-transparent w-[68px] px-2 py-1.5 time-no-icon"
        style={{ color: "var(--color-ink)" }}
      />
      <div className="w-px self-stretch flex-shrink-0" style={{ background: "var(--color-border)" }} />
      <div className="flex flex-col w-7">
        <StepBtn onClick={() => onChange(stepTime(value, -15))}>
          <svg width="10" height="6" viewBox="0 0 10 6" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
            <path d="M1 5L5 1l4 4" />
          </svg>
        </StepBtn>
        <div className="h-px flex-shrink-0" style={{ background: "var(--color-border)" }} />
        <StepBtn onClick={() => onChange(stepTime(value, 15))}>
          <svg width="10" height="6" viewBox="0 0 10 6" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
            <path d="M1 1l4 4 4-4" />
          </svg>
        </StepBtn>
      </div>
    </div>
  );
}

function PencilIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M8.5 1.5 10.5 3.5 4 10H2V8L8.5 1.5Z" />
    </svg>
  );
}

function XIcon() {
  return (
    <svg width="11" height="11" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
      <path d="M2 2l6 6M8 2l-6 6" />
    </svg>
  );
}

function TaskEmptyIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 18 18" fill="none" stroke="var(--color-muted)" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="2" width="14" height="14" rx="3" /><path d="M5 6h8M5 9h5M5 12h3" />
    </svg>
  );
}

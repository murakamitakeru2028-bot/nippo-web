"use client";

import { useCallback, useState } from "react";
import Timeline from "@/components/Timeline";
import TaskPanel from "@/components/TaskPanel";
import SlackPreview from "@/components/SlackPreview";
import CalendarPanel from "@/components/CalendarPanel";
import { useTheme } from "@/components/ThemeProvider";

export type TaskItem = {
  id: string;
  startTime: string;
  endTime: string;
  category: string;
  content: string;
};

const TODAY = new Date().toISOString().split("T")[0];

export default function Home() {
  const [date, setDate] = useState(TODAY);
  const [tasks, setTasks] = useState<TaskItem[]>([
    { id: "default-asahai", startTime: "09:00", endTime: "09:15", category: "朝会", content: "" },
    { id: "default-kyukei", startTime: "12:30", endTime: "13:30", category: "休憩", content: "" },
    { id: "default-yukai",  startTime: "17:00", endTime: "17:15", category: "夕会", content: "" },
  ]);
  const [reflection, setReflection] = useState("");
  const [showPreview, setShowPreview] = useState(false);
  const [googleConnected, setGoogleConnected] = useState(false);
  const [slackConnected, setSlackConnected] = useState(false);
  const [status, setStatus] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState("");
  const { isDark, toggle: toggleTheme } = useTheme();

  const addTask    = useCallback((t: TaskItem) => setTasks(p => [...p, t]), []);
  const updateTask = useCallback((id: string, u: Partial<TaskItem>) =>
    setTasks(p => p.map(t => t.id === id ? { ...t, ...u } : t)), []);
  const removeTask = useCallback((id: string) =>
    setTasks(p => p.filter(t => t.id !== id)), []);

  const handleSubmit = async () => {
    setStatus("sending"); setErrorMsg("");
    try {
      const res = await fetch("/api/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date, tasks, reflection }),
      });
      if (!res.ok) throw new Error((await res.json()).error ?? "送信エラー");
      setStatus("done");
    } catch (e) {
      setStatus("error");
      setErrorMsg(e instanceof Error ? e.message : "不明なエラー");
    }
  };

  return (
    <div className="h-screen flex flex-col overflow-hidden" style={{ background: "var(--color-bg)" }}>

      {/* ── ヘッダー ── */}
      <header
        className="flex-shrink-0 flex items-center justify-between px-6 border-b"
        style={{
          height: 52,
          background: "var(--color-paper)",
          borderColor: "var(--color-border)",
        }}
      >
        {/* 左：ロゴ */}
        <div className="flex items-center gap-2.5">
          <div className="w-6 h-6 rounded-lg flex items-center justify-center flex-shrink-0"
            style={{ background: "var(--accent)" }}>
            <NoteIcon />
          </div>
          <span className="font-semibold text-[15px]" style={{ color: "var(--color-ink)" }}>日報</span>
        </div>

        {/* 中：サービス連携 */}
        <div className="flex items-center gap-1.5">
          <ServiceChip label="Google" connected={googleConnected}
            onClick={() => setGoogleConnected(v => !v)} icon={<GoogleIcon />} />
          <ServiceChip label="Slack" connected={slackConnected}
            onClick={() => setSlackConnected(v => !v)} icon={<SlackIcon />} />
        </div>

        {/* 右：アクション */}
        <div className="flex items-center gap-1">
          <IconBtn onClick={toggleTheme} title={isDark ? "ライトモード" : "ダークモード"}>
            {isDark ? <SunIcon /> : <MoonIcon />}
          </IconBtn>
          <IconBtn onClick={() => setShowPreview(v => !v)} active={showPreview} title="Slackプレビュー">
            <EyeIcon />
          </IconBtn>
          <button
            onClick={handleSubmit}
            disabled={status === "sending" || tasks.length === 0}
            className="ml-1.5 h-8 px-4 rounded-xl text-[13px] font-semibold text-white transition-all active:scale-95 disabled:opacity-30"
            style={{ background: "var(--accent)" }}
          >
            {status === "sending" ? "送信中…" : "送信"}
          </button>
        </div>
      </header>

      {/* ステータス */}
      {status === "done" && (
        <div className="flex-shrink-0 py-2 text-center text-[12px] font-medium fade-up"
          style={{ background: "rgba(5,150,105,0.08)", color: "var(--color-pos)", borderBottom: "1px solid rgba(5,150,105,0.15)" }}>
          送信完了！スプレッドシート・カレンダー・Slackに送りました
        </div>
      )}
      {status === "error" && (
        <div className="flex-shrink-0 py-2 text-center text-[12px] font-medium fade-up"
          style={{ background: "rgba(220,38,38,0.06)", color: "var(--color-neg)", borderBottom: "1px solid rgba(220,38,38,0.15)" }}>
          エラー: {errorMsg}
        </div>
      )}

      {/* ── メインレイアウト ── */}
      <div className="flex-1 overflow-hidden flex items-stretch px-4 py-4 gap-4 justify-center">

        {showPreview ? (
          /* プレビュー：カレンダー非表示、中央に全幅 */
          <div className="flex-1 overflow-y-auto rounded-2xl px-10 py-8 max-w-2xl"
            style={{ background: "var(--color-paper)", boxShadow: "var(--shadow-card)" }}>
            <SlackPreview date={date} tasks={tasks} reflection={reflection} />
          </div>
        ) : (
          <>
            {/* ── 左：カレンダーカード ── */}
            <div
              className="w-[400px] flex-shrink-0 overflow-y-auto rounded-2xl"
              style={{ background: "var(--color-paper)", boxShadow: "var(--shadow-card)" }}
            >
              <CalendarPanel tasks={tasks} selectedDate={date} onDateChange={setDate} />
            </div>

            {/* ── 右：ワークスペースカード（タイムライン＋タスク） ── */}
            <div
              className="flex-1 overflow-hidden rounded-2xl flex max-w-[900px]"
              style={{ background: "var(--color-paper)", boxShadow: "var(--shadow-card)" }}
            >
              {/* タイムライン */}
              <div className="flex-1 overflow-y-auto min-w-0">
                <Timeline tasks={tasks} date={date} onAdd={addTask} onUpdate={updateTask} onRemove={removeTask} />
              </div>

              {/* 縦仕切り線 */}
              <div className="flex-shrink-0 w-px" style={{ background: "var(--color-border)" }} />

              {/* タスクパネル */}
              <div className="w-[300px] flex-shrink-0 flex flex-col overflow-hidden">
                <TaskPanel
                  tasks={tasks}
                  onAdd={addTask}
                  onUpdate={updateTask}
                  onRemove={removeTask}
                  reflection={reflection}
                  onReflectionChange={setReflection}
                />
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/* ── アイコンボタン ── */
function IconBtn({ children, onClick, title, active }: {
  children: React.ReactNode; onClick: () => void; title?: string; active?: boolean;
}) {
  const [hov, setHov] = useState(false);
  const lit = active || hov;
  return (
    <button onClick={onClick} title={title}
      onMouseEnter={() => setHov(true)} onMouseLeave={() => setHov(false)}
      className="w-8 h-8 rounded-xl flex items-center justify-center transition-colors"
      style={{ background: lit ? "var(--color-subtle)" : "transparent", color: lit ? "var(--color-ink)" : "var(--color-muted)" }}>
      {children}
    </button>
  );
}

/* ── サービスチップ ── */
function ServiceChip({ label, connected, onClick, icon }: {
  label: string; connected: boolean; onClick: () => void; icon: React.ReactNode;
}) {
  return (
    <button onClick={onClick}
      className="flex items-center gap-1.5 text-[12px] font-medium px-2.5 py-1 rounded-xl transition-all cursor-pointer"
      style={{
        background: connected ? "rgba(5,150,105,0.08)" : "var(--color-subtle)",
        color: connected ? "var(--color-pos)" : "var(--color-muted)",
        border: `1px solid ${connected ? "rgba(5,150,105,0.2)" : "transparent"}`,
      }}
      title={`${label}: ${connected ? "連携中" : "未連携"}`}>
      <span className="w-3.5 h-3.5 flex items-center justify-center">{icon}</span>
      {label}
      <span className="w-1.5 h-1.5 rounded-full flex-shrink-0"
        style={{ background: connected ? "var(--color-pos)" : "var(--color-border)" }} />
    </button>
  );
}

/* ── アイコン群 ── */
function NoteIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 13 13" fill="none" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <rect x="1.5" y="1.5" width="10" height="10" rx="2" />
      <path d="M4 4.5h5M4 6.5h5M4 8.5h3" />
    </svg>
  );
}
const SUN_RAYS = [0,45,90,135,180,225,270,315].map(deg => {
  const r = (Math.PI * deg) / 180;
  return { deg, x1: 7.5+Math.cos(r)*4, y1: 7.5+Math.sin(r)*4, x2: 7.5+Math.cos(r)*5.5, y2: 7.5+Math.sin(r)*5.5 };
});

function SunIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 15 15" fill="none" aria-hidden>
      <circle cx="7.5" cy="7.5" r="2.3" stroke="currentColor" strokeWidth="1.25" />
      {SUN_RAYS.map(({ deg, x1, y1, x2, y2 }) => (
        <line key={deg} x1={x1} y1={y1} x2={x2} y2={y2} stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" />
      ))}
    </svg>
  );
}
function MoonIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 15 15" fill="none" aria-hidden>
      <path d="M12.5 9.5a5.5 5.5 0 0 1-7-7 5.5 5.5 0 1 0 7 7z" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
function EyeIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 15 15" fill="none" aria-hidden>
      <path d="M1 7.5C1 7.5 3.5 3 7.5 3s6.5 4.5 6.5 4.5S12.5 12 7.5 12 1 7.5 1 7.5z" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="7.5" cy="7.5" r="1.8" stroke="currentColor" strokeWidth="1.25" />
    </svg>
  );
}
function GoogleIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"/>
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
    </svg>
  );
}
function SlackIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 54 54">
      <path fill="#E01E5A" d="M19.7 32.3c0 2.7-2.2 4.9-4.9 4.9s-4.9-2.2-4.9-4.9 2.2-4.9 4.9-4.9h4.9v4.9z"/>
      <path fill="#E01E5A" d="M22.2 32.3c0-2.7 2.2-4.9 4.9-4.9s4.9 2.2 4.9 4.9v12.3c0 2.7-2.2 4.9-4.9 4.9s-4.9-2.2-4.9-4.9V32.3z"/>
      <path fill="#36C5F0" d="M27.1 19.7c-2.7 0-4.9-2.2-4.9-4.9s2.2-4.9 4.9-4.9 4.9 2.2 4.9 4.9v4.9h-4.9z"/>
      <path fill="#36C5F0" d="M27.1 22.2c2.7 0 4.9 2.2 4.9 4.9s-2.2 4.9-4.9 4.9H14.8c-2.7 0-4.9-2.2-4.9-4.9s2.2-4.9 4.9-4.9h12.3z"/>
      <path fill="#2EB67D" d="M39.7 27.1c0-2.7 2.2-4.9 4.9-4.9s4.9 2.2 4.9 4.9-2.2 4.9-4.9 4.9h-4.9v-4.9z"/>
      <path fill="#2EB67D" d="M37.2 27.1c0 2.7-2.2 4.9-4.9 4.9s-4.9-2.2-4.9-4.9V14.8c0-2.7 2.2-4.9 4.9-4.9s4.9 2.2 4.9 4.9v12.3z"/>
      <path fill="#ECB22E" d="M32.3 39.7c2.7 0 4.9 2.2 4.9 4.9s-2.2 4.9-4.9 4.9-4.9-2.2-4.9-4.9v-4.9h4.9z"/>
      <path fill="#ECB22E" d="M32.3 37.2c-2.7 0-4.9-2.2-4.9-4.9s2.2-4.9 4.9-4.9h12.3c2.7 0 4.9 2.2 4.9 4.9s-2.2 4.9-4.9 4.9H32.3z"/>
    </svg>
  );
}

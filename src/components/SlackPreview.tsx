"use client";

import { TaskItem } from "@/app/page";
import { useCatColor } from "./Timeline";

type Props = { date: string; tasks: TaskItem[]; reflection: string };

export default function SlackPreview({ date, tasks, reflection }: Props) {
  const catColors = useCatColor();
  const formattedDate = new Date(date).toLocaleDateString("ja-JP", {
    year: "numeric", month: "long", day: "numeric", weekday: "short",
  });
  const sorted = [...tasks].sort((a, b) => a.startTime.localeCompare(b.startTime));

  return (
    <div className="max-w-xl mx-auto space-y-3">
      <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--color-muted)" }}>
        Slackプレビュー
      </p>

      <div
        className="rounded-2xl overflow-hidden"
        style={{ background: "var(--color-paper)", boxShadow: "0 2px 12px rgba(0,0,0,0.08)", border: "1px solid var(--color-border)" }}
      >
        <div className="flex">
          <div className="w-1 flex-shrink-0" style={{ background: "var(--accent)" }} />
          <div className="flex-1 p-5">
            <p className="font-bold text-sm mb-4" style={{ color: "var(--color-ink)" }}>
              📋 日報 {formattedDate}
            </p>

            <p className="text-xs font-semibold mb-2" style={{ color: "var(--color-muted)" }}>
              【本日のタスク】
            </p>
            <div className="space-y-1.5 mb-4">
              {sorted.length === 0 ? (
                <p className="text-xs" style={{ color: "var(--color-muted)" }}>（タスクを入力してください）</p>
              ) : (
                sorted.filter((t) => t.content || t.category).map((t) => {
                  const col = catColors[t.category];
                  return (
                    <div key={t.id} className="flex items-center gap-2 text-xs">
                      <span style={{ color: "var(--color-muted)" }}>•</span>
                      <span className="tabular-nums flex-shrink-0" style={{ color: "var(--color-muted)" }}>
                        {t.startTime}〜{t.endTime}
                      </span>
                      {t.category && (
                        <span
                          className="px-1.5 py-0.5 rounded-full font-medium flex-shrink-0"
                          style={{ color: col?.text ?? "var(--color-muted)", background: col?.bg ?? "var(--color-bg)" }}
                        >
                          {t.category}
                        </span>
                      )}
                      <span style={{ color: "var(--color-ink)" }}>{t.content}</span>
                    </div>
                  );
                })
              )}
            </div>

            <p className="text-xs font-semibold mb-1" style={{ color: "var(--color-muted)" }}>
              【振り返り】
            </p>
            <p className="text-xs whitespace-pre-wrap" style={{ color: "var(--color-ink)" }}>
              {reflection || "（なし）"}
            </p>
          </div>
        </div>
      </div>

      <p className="text-xs text-center" style={{ color: "var(--color-muted)" }}>
        これがSlackに投稿される内容です
      </p>
    </div>
  );
}

"use client";

import { useState } from "react";

type Props = {
  googleConnected: boolean;
  slackConnected: boolean;
  onGoogleToggle: () => void;
  onSlackToggle: () => void;
};

export default function ConnectionBar({ googleConnected, slackConnected, onGoogleToggle, onSlackToggle }: Props) {
  const [open, setOpen] = useState(false);

  return (
    <div
      className="flex-shrink-0 border-b"
      style={{ borderColor: "var(--apple-separator)", background: "var(--apple-card)" }}
    >
      {/* 折りたたみヘッダー */}
      <button
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between px-6 py-2.5 text-left"
      >
        <div className="flex items-center gap-3">
          <span className="text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--apple-secondary)" }}>
            サービス連携
          </span>
          <div className="flex items-center gap-2">
            <StatusDot connected={googleConnected} label="Google" />
            <StatusDot connected={slackConnected} label="Slack" />
          </div>
        </div>
        <span className="text-xs" style={{ color: "var(--apple-secondary)" }}>
          {open ? "▲" : "▼"}
        </span>
      </button>

      {/* 展開パネル */}
      {open && (
        <div className="px-6 pb-4 flex flex-wrap gap-3">
          <ServiceCard
            icon={<GoogleIcon />}
            name="Google"
            description="スプレッドシート・カレンダー"
            connected={googleConnected}
            onToggle={onGoogleToggle}
          />
          <ServiceCard
            icon={<SlackIcon />}
            name="Slack"
            description="日報を投稿"
            connected={slackConnected}
            onToggle={onSlackToggle}
          />
        </div>
      )}
    </div>
  );
}

function StatusDot({ connected, label }: { connected: boolean; label: string }) {
  return (
    <span className="flex items-center gap-1 text-xs" style={{ color: "var(--apple-secondary)" }}>
      <span
        className="w-1.5 h-1.5 rounded-full"
        style={{ background: connected ? "#34C759" : "var(--apple-separator)" }}
      />
      {label}
    </span>
  );
}

function ServiceCard({
  icon, name, description, connected, onToggle,
}: {
  icon: React.ReactNode;
  name: string;
  description: string;
  connected: boolean;
  onToggle: () => void;
}) {
  return (
    <div
      className="flex items-center gap-3 px-4 py-3 rounded-xl border"
      style={{
        borderColor: connected ? "rgba(52,199,89,0.4)" : "var(--apple-separator)",
        background: connected ? "rgba(52,199,89,0.04)" : "var(--apple-bg)",
        minWidth: "220px",
      }}
    >
      <div className="w-8 h-8 flex items-center justify-center">{icon}</div>
      <div className="flex-1">
        <p className="text-sm font-medium" style={{ color: "var(--apple-label)" }}>{name}</p>
        <p className="text-xs" style={{ color: "var(--apple-secondary)" }}>{description}</p>
      </div>
      <button
        onClick={onToggle}
        className="text-xs font-semibold px-3 py-1.5 rounded-full transition-all"
        style={{
          background: connected ? "rgba(255,59,48,0.1)" : "var(--apple-blue)",
          color: connected ? "var(--apple-destructive)" : "white",
        }}
      >
        {connected ? "解除" : "連携"}
      </button>
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
    </svg>
  );
}

function SlackIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 54 54">
      <path fill="#E01E5A" d="M19.7 32.3c0 2.7-2.2 4.9-4.9 4.9s-4.9-2.2-4.9-4.9 2.2-4.9 4.9-4.9h4.9v4.9z" />
      <path fill="#E01E5A" d="M22.2 32.3c0-2.7 2.2-4.9 4.9-4.9s4.9 2.2 4.9 4.9v12.3c0 2.7-2.2 4.9-4.9 4.9s-4.9-2.2-4.9-4.9V32.3z" />
      <path fill="#36C5F0" d="M27.1 19.7c-2.7 0-4.9-2.2-4.9-4.9s2.2-4.9 4.9-4.9 4.9 2.2 4.9 4.9v4.9h-4.9z" />
      <path fill="#36C5F0" d="M27.1 22.2c2.7 0 4.9 2.2 4.9 4.9s-2.2 4.9-4.9 4.9H14.8c-2.7 0-4.9-2.2-4.9-4.9s2.2-4.9 4.9-4.9h12.3z" />
      <path fill="#2EB67D" d="M39.7 27.1c0-2.7 2.2-4.9 4.9-4.9s4.9 2.2 4.9 4.9-2.2 4.9-4.9 4.9h-4.9v-4.9z" />
      <path fill="#2EB67D" d="M37.2 27.1c0 2.7-2.2 4.9-4.9 4.9s-4.9-2.2-4.9-4.9V14.8c0-2.7 2.2-4.9 4.9-4.9s4.9 2.2 4.9 4.9v12.3z" />
      <path fill="#ECB22E" d="M32.3 39.7c2.7 0 4.9 2.2 4.9 4.9s-2.2 4.9-4.9 4.9-4.9-2.2-4.9-4.9v-4.9h4.9z" />
      <path fill="#ECB22E" d="M32.3 37.2c-2.7 0-4.9-2.2-4.9-4.9s2.2-4.9 4.9-4.9h12.3c2.7 0 4.9 2.2 4.9 4.9s-2.2 4.9-4.9 4.9H32.3z" />
    </svg>
  );
}

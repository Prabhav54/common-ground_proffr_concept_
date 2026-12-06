"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { Check, Copy, ExternalLink, Mail, Send } from "lucide-react";
import { Button } from "@/components/ui";

export type SendResult = { mode: "test" | "founder"; recipient: string; threadUrl: string | null };

/**
 * Send buttons for a draft. Sending always goes through the user's own Gmail;
 * a founder send takes two clicks, the second naming the address it goes to.
 */
export function SendControls({
  sender,
  canConnect,
  to,
  subject,
  body,
  payload,
  disabled,
  onSent,
  onError,
}: {
  sender: string | null;
  /** Whether Google sign-in is set up. Without it, drafts open in Gmail's compose window instead. */
  canConnect: boolean;
  to: string;
  subject: string;
  body: string;
  payload: () => object;
  disabled?: boolean;
  onSent: (r: SendResult) => void;
  onError: (message: string) => void;
}) {
  const pathname = usePathname();
  const [busy, setBusy] = useState<"test" | "founder" | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [opened, setOpened] = useState(false);
  const [copied, setCopied] = useState(false);

  // Not connected: Gmail's compose window works for everyone; connecting is offered on top when sign-in is set up.
  if (!sender) {
    const compose = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(to.trim())}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    async function markSent() {
      setBusy("founder");
      const res = await fetch("/api/outreach/mark-sent", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...payload(), to }),
      });
      const data = await res.json();
      setBusy(null);
      if (!res.ok) return onError(data.error ?? "Could not record the send.");
      setOpened(false);
      onSent(data as SendResult);
    }
    if (opened) {
      return (
        <div className="flex animate-[fade-in_.15s_ease-out] items-center gap-2">
          <span className="hidden text-xs text-muted sm:inline">Sent it from Gmail?</span>
          <Button onClick={() => setOpened(false)} disabled={busy !== null}>Not yet</Button>
          <Button variant="primary" onClick={markSent} disabled={busy !== null}>
            <Check size={13} /> {busy ? "Saving…" : "Mark as sent"}
          </Button>
        </div>
      );
    }
    return (
      <div className="flex flex-wrap items-center gap-2">
        {canConnect && (
          <a
            href={`/api/auth/google?next=${encodeURIComponent(pathname)}`}
            title="Send and track from inside the app"
            className="press inline-flex items-center gap-1.5 rounded-md px-2 py-1.5 text-[13px] text-muted hover:bg-raised hover:text-ink"
          >
            <Mail size={13} /> Connect Gmail
          </a>
        )}
        <Button
          onClick={async () => {
            await navigator.clipboard.writeText(`Subject: ${subject}\n\n${body}`);
            setCopied(true);
            window.setTimeout(() => setCopied(false), 1500);
          }}
          disabled={disabled}
          aria-label="Copy email"
        >
          {copied ? <Check size={13} /> : <Copy size={13} />} {copied ? "Copied" : "Copy"}
        </Button>
        <a
          href={compose}
          target="_blank"
          rel="noreferrer"
          onClick={() => setOpened(true)}
          aria-disabled={disabled || !to.trim()}
          className={`press inline-flex items-center gap-1.5 rounded-md border border-accent bg-accent px-3 py-1.5 text-[13px] font-semibold text-accent-ink hover:bg-accent-hover ${disabled || !to.trim() ? "pointer-events-none opacity-45" : ""}`}
        >
          <Send size={13} /> Open in Gmail <ExternalLink size={11} />
        </a>
      </div>
    );
  }

  async function send(mode: "test" | "founder") {
    setBusy(mode);
    const res = await fetch("/api/outreach/send", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...payload(), mode, to, confirmed: mode === "founder" }),
    });
    const data = await res.json();
    setBusy(null);
    setConfirming(false);
    if (!res.ok) return onError(data.error ?? "Could not send.");
    onSent(data as SendResult);
  }

  if (confirming) {
    return (
      <div className="flex animate-[fade-in_.15s_ease-out] items-center gap-2">
        <span className="hidden text-xs text-muted sm:inline">Send from {sender}?</span>
        <Button onClick={() => setConfirming(false)} disabled={busy !== null}>Cancel</Button>
        <Button variant="primary" onClick={() => send("founder")} disabled={busy !== null}>
          <Send size={13} /> {busy === "founder" ? "Sending…" : `Send to ${to}`}
        </Button>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <Button onClick={() => send("test")} disabled={disabled || busy !== null}>
        {busy === "test" ? "Sending…" : "Send test to me"}
      </Button>
      <Button variant="primary" onClick={() => setConfirming(true)} disabled={disabled || busy !== null || !to.trim()}>
        <Send size={13} /> Send
      </Button>
    </div>
  );
}

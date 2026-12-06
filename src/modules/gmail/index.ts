import { gmailAccessToken } from "@/modules/accounts";

/** RFC 2047 encoding for a header that may contain non-ASCII text. */
function encodeHeader(value: string): string {
  return /^[\x20-\x7e]*$/.test(value) ? value : `=?UTF-8?B?${Buffer.from(value, "utf8").toString("base64")}?=`;
}

/** A plain-text RFC 2822 message, base64url-encoded as the Gmail API expects. */
export function buildRawMessage({ to, subject, body, fromName, fromEmail }: { to: string; subject: string; body: string; fromName?: string; fromEmail: string }) {
  const from = fromName ? `${encodeHeader(fromName)} <${fromEmail}>` : fromEmail;
  const lines = [
    `From: ${from}`,
    `To: ${to}`,
    `Subject: ${encodeHeader(subject)}`,
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=UTF-8",
    "Content-Transfer-Encoding: base64",
    "",
    Buffer.from(body.replace(/\r?\n/g, "\r\n"), "utf8").toString("base64").replace(/.{76}/g, "$&\r\n"),
  ];
  return Buffer.from(lines.join("\r\n"), "utf8").toString("base64url");
}

export type GmailSent = { messageId: string; threadId: string; threadUrl: string };

/** Sends from the signed-in user's own Gmail. */
export async function sendFromGmail(userId: string, msg: { to: string; subject: string; body: string; fromName?: string; fromEmail: string }): Promise<GmailSent> {
  const token = await gmailAccessToken(userId);
  const res = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify({ raw: buildRawMessage(msg) }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error?.message ?? "Gmail refused the message");
  return { messageId: data.id, threadId: data.threadId, threadUrl: `https://mail.google.com/mail/u/0/#all/${data.threadId}` };
}

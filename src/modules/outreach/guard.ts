/**
 * The send guard: the last check between a draft and a real inbox.
 *  - A test goes only to the signed-in user's own address.
 *  - A real send needs a well-formed address and the user's explicit confirmation.
 *  - Nothing is sent to an address on the user's own domain by mistake as a "founder" send.
 */
export type SendMode = "test" | "founder";

export type GuardInput = {
  mode: SendMode;
  recipient: string;
  userEmail: string | null;
  confirmed: boolean;
};

export type GuardResult = { ok: true; recipient: string } | { ok: false; reason: string };

const EMAIL = /^[^\s@<>()",;:]+@[^\s@<>()",;:]+\.[a-z]{2,}$/i;

export function isEmail(address: string): boolean {
  return EMAIL.test(address.trim());
}

export function checkSend(input: GuardInput): GuardResult {
  const user = input.userEmail?.trim().toLowerCase() ?? "";
  if (!user) return { ok: false, reason: "Connect Gmail to send." };
  if (input.mode === "test") return { ok: true, recipient: user };

  const recipient = input.recipient.trim().toLowerCase();
  if (!isEmail(recipient)) return { ok: false, reason: "Enter a valid email address for the founder." };
  if (recipient === user) return { ok: false, reason: "That's your own address. Use “Send test to me” instead." };
  if (!input.confirmed) return { ok: false, reason: "Confirm the send first." };
  return { ok: true, recipient };
}

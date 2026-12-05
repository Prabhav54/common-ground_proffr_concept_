import nodemailer, { type Transporter } from "nodemailer";
import { env, hasSmtp } from "@/lib/env";

export type SendResult = {
  messageId: string;
  previewUrl: string | null;
  via: "smtp" | "ethereal";
};

type Transport = { transporter: Transporter; via: SendResult["via"]; from: string };

let etherealTransport: Promise<Transport> | undefined;

function smtpTransport(): Transport {
  const e = env();
  const port = e.SMTP_PORT;
  return {
    transporter: nodemailer.createTransport({
      host: e.SMTP_HOST,
      port,
      secure: port === 465,
      auth: { user: e.SMTP_USER!, pass: e.SMTP_PASS! },
    }),
    via: "smtp",
    from: e.SMTP_FROM || e.SMTP_USER!,
  };
}

/** Ethereal accounts are throwaway SMTP inboxes; nothing sent there is delivered. */
function ethereal(): Promise<Transport> {
  etherealTransport ??= nodemailer.createTestAccount().then((account) => ({
    transporter: nodemailer.createTransport({
      host: account.smtp.host,
      port: account.smtp.port,
      secure: account.smtp.secure,
      auth: { user: account.user, pass: account.pass },
    }),
    via: "ethereal" as const,
    from: `Founder Outreach test <${account.user}>`,
  }));
  etherealTransport.catch(() => {
    etherealTransport = undefined;
  });
  return etherealTransport;
}

export async function sendMail(to: string, subject: string, text: string): Promise<SendResult> {
  const t = hasSmtp() ? smtpTransport() : await ethereal();
  const info = await t.transporter.sendMail({
    from: t.from,
    to,
    subject: `[Test] ${subject}`,
    text: `${text}\n\n--\nTest send from Founder Outreach. The real founder was not emailed.`,
  });
  const preview = t.via === "ethereal" ? nodemailer.getTestMessageUrl(info) : false;
  return { messageId: info.messageId, previewUrl: preview || null, via: t.via };
}

export function mailMode(): SendResult["via"] {
  return hasSmtp() ? "smtp" : "ethereal";
}

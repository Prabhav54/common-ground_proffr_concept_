/**
 * SMTP mailbox probe: connects to the MX host on port 25, says HELO, gives an
 * empty sender, asks RCPT TO for the address and for a random address on the
 * same domain, then QUITs. No message is ever sent (no DATA command).
 *
 * Only usable from a machine with outbound port 25 open. Vercel, most cloud
 * functions and most home ISPs block it, so the web app never calls this; it
 * runs from scripts/smtp-probe.ts on a small VPS.
 */
import net from "node:net";

export type ProbeResult =
  | { outcome: "accepted"; code: number; catchAll: boolean }
  | { outcome: "rejected"; code: number }
  | { outcome: "unknown"; reason: string };

function readReply(socket: net.Socket, timeoutMs: number): Promise<{ code: number; text: string }> {
  return new Promise((resolve, reject) => {
    let buf = "";
    const timer = setTimeout(() => cleanup(new Error("timeout")), timeoutMs);
    const onData = (chunk: Buffer) => {
      buf += chunk.toString("utf8");
      const lines = buf.split("\r\n").filter(Boolean);
      const last = lines[lines.length - 1];
      if (last && /^\d{3} /.test(last)) cleanup(null, { code: Number(last.slice(0, 3)), text: buf });
    };
    const onError = (err: Error) => cleanup(err);
    function cleanup(err: Error | null, value?: { code: number; text: string }) {
      clearTimeout(timer);
      socket.off("data", onData);
      socket.off("error", onError);
      if (err) reject(err);
      else resolve(value!);
    }
    socket.on("data", onData);
    socket.on("error", onError);
  });
}

async function command(socket: net.Socket, line: string, timeoutMs: number) {
  socket.write(`${line}\r\n`);
  return readReply(socket, timeoutMs);
}

export async function probeMailbox(mxHost: string, address: string, timeoutMs = 8000): Promise<ProbeResult> {
  const domain = address.split("@")[1];
  const randomLocal = `zz-${Math.random().toString(36).slice(2, 10)}-nobody`;
  const socket = net.createConnection({ host: mxHost, port: 25 });
  socket.setTimeout(timeoutMs);
  try {
    await new Promise<void>((resolve, reject) => {
      socket.once("connect", resolve);
      socket.once("error", reject);
      socket.once("timeout", () => reject(new Error("connect timeout (port 25 is probably blocked)")));
    });
    const greet = await readReply(socket, timeoutMs);
    if (greet.code !== 220) return { outcome: "unknown", reason: `greeting ${greet.code}` };
    await command(socket, "HELO probe.local", timeoutMs);
    await command(socket, "MAIL FROM:<>", timeoutMs);
    const real = await command(socket, `RCPT TO:<${address}>`, timeoutMs);
    const fake = await command(socket, `RCPT TO:<${randomLocal}@${domain}>`, timeoutMs);
    await command(socket, "QUIT", timeoutMs).catch(() => undefined);

    if (real.code >= 500) return { outcome: "rejected", code: real.code };
    if (real.code >= 200 && real.code < 300) {
      return { outcome: "accepted", code: real.code, catchAll: fake.code >= 200 && fake.code < 300 };
    }
    return { outcome: "unknown", reason: `RCPT ${real.code}` };
  } catch (err) {
    return { outcome: "unknown", reason: (err as Error).message };
  } finally {
    socket.destroy();
  }
}

import { describe, expect, it } from "vitest";
import { checkSend, isEmail } from "./guard";

const me = "me@gmail.com";

describe("checkSend", () => {
  it("refuses everything until Gmail is connected", () => {
    expect(checkSend({ mode: "test", recipient: "", userEmail: null, confirmed: true }).ok).toBe(false);
  });

  it("sends tests only to the user's own address, whatever was typed", () => {
    const r = checkSend({ mode: "test", recipient: "founder@startup.com", userEmail: "Me@Gmail.com", confirmed: false });
    expect(r).toEqual({ ok: true, recipient: me });
  });

  it("needs a confirmed, valid founder address", () => {
    expect(checkSend({ mode: "founder", recipient: "not-an-email", userEmail: me, confirmed: true }).ok).toBe(false);
    expect(checkSend({ mode: "founder", recipient: "asha@startup.com", userEmail: me, confirmed: false }).ok).toBe(false);
    expect(checkSend({ mode: "founder", recipient: " Asha@Startup.com ", userEmail: me, confirmed: true })).toEqual({ ok: true, recipient: "asha@startup.com" });
  });

  it("does not treat the user's own address as a founder send", () => {
    expect(checkSend({ mode: "founder", recipient: me, userEmail: me, confirmed: true }).ok).toBe(false);
  });
});

describe("isEmail", () => {
  it("rejects header injection attempts", () => {
    expect(isEmail("a@b.com\r\nBcc: x@y.com")).toBe(false);
    expect(isEmail("a@b.com, c@d.com")).toBe(false);
  });
});

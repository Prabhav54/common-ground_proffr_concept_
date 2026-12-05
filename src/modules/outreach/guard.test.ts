import { describe, expect, it } from "vitest";
import { checkRecipient, checkTestAddress } from "./guard";

const blocked = ["smallest.ai", "zepto.com", "firstclub.co.in"];

describe("checkTestAddress", () => {
  it("accepts a personal inbox", () => {
    expect(checkTestAddress("me@gmail.com", blocked).ok).toBe(true);
  });

  it("rejects startup domains and their subdomains", () => {
    expect(checkTestAddress("anyone@smallest.ai", blocked).ok).toBe(false);
    expect(checkTestAddress("x@mail.zepto.com", blocked).ok).toBe(false);
  });

  it("does not confuse look-alike domains with blocked ones", () => {
    expect(checkTestAddress("me@notzepto.com", blocked).ok).toBe(true);
  });

  it("rejects malformed addresses", () => {
    expect(checkTestAddress("not-an-email", blocked).ok).toBe(false);
  });
});

describe("checkRecipient", () => {
  const base = { declaredTestEmail: "me@gmail.com", blockedDomains: blocked };

  it("allows only the declared test address", () => {
    expect(checkRecipient({ ...base, recipient: "Me@Gmail.com" }).ok).toBe(true);
    expect(checkRecipient({ ...base, recipient: "friend@gmail.com" }).ok).toBe(false);
  });

  it("refuses when no test address is set", () => {
    expect(checkRecipient({ ...base, declaredTestEmail: null, recipient: "me@gmail.com" }).ok).toBe(false);
  });

  it("refuses a founder address even if someone saved it as their test address", () => {
    const r = checkRecipient({ declaredTestEmail: "sudarshan@smallest.ai", blockedDomains: blocked, recipient: "sudarshan@smallest.ai" });
    expect(r.ok).toBe(false);
  });

  it("refuses any address the finder generated", () => {
    const r = checkRecipient({
      declaredTestEmail: "ravi@personal.dev",
      blockedDomains: [],
      generatedAddresses: ["ravi@personal.dev"],
      recipient: "ravi@personal.dev",
    });
    expect(r.ok).toBe(false);
  });
});

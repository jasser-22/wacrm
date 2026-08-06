import crypto from "node:crypto";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { verifyMetaWebhookSignature } from "./webhook-signature";

const SECRET = process.env.META_APP_SECRET!;

function signedHeader(body: string, secret: string = SECRET): string {
  const hex = crypto.createHmac("sha256", secret).update(body).digest("hex");
  return `sha256=${hex}`;
}

describe("verifyMetaWebhookSignature", () => {
  it("accepts a request signed with the correct secret", () => {
    const body = JSON.stringify({ object: "whatsapp_business_account" });
    expect(verifyMetaWebhookSignature(body, signedHeader(body))).toBe(true);
  });

  it("rejects a signature computed with a different secret", () => {
    const body = "{}";
    expect(verifyMetaWebhookSignature(body, signedHeader(body, "wrong"))).toBe(
      false,
    );
  });

  it("rejects when the body has been tampered with after signing", () => {
    const original = '{"entry":[]}';
    const header = signedHeader(original);
    const tampered = '{"entry":[{"id":"injected"}]}';
    expect(verifyMetaWebhookSignature(tampered, header)).toBe(false);
  });

  it("rejects a missing header", () => {
    expect(verifyMetaWebhookSignature("anything", null)).toBe(false);
  });

  it("accepts a signature header without the sha256= prefix", () => {
    const body = "{}";
    const hex = crypto
      .createHmac("sha256", SECRET)
      .update(body)
      .digest("hex");
    expect(verifyMetaWebhookSignature(body, hex)).toBe(true);
  });

  it("accepts a request signed with an explicit account-level secret", () => {
    const body = JSON.stringify({ object: "whatsapp_business_account" });
    const accountSecret = "acct-secret-2";
    const header = signedHeader(body, accountSecret);
    expect(
      verifyMetaWebhookSignature(body, header, [accountSecret]),
    ).toBe(true);
  });

  it("rejects when explicit secrets are present but none match", () => {
    const body = "{}";
    const header = signedHeader(body, "real-secret");
    expect(
      verifyMetaWebhookSignature(body, header, ["wrong-1", "wrong-2"]),
    ).toBe(false);
  });

  it("accepts a signature produced with WHATSAPP_APP_SECRET when META_APP_SECRET is absent", () => {
    const originalMetaSecret = process.env.META_APP_SECRET;
    const originalWhatsAppSecret = process.env.WHATSAPP_APP_SECRET;
    try {
      delete process.env.META_APP_SECRET;
      process.env.WHATSAPP_APP_SECRET = "alt-secret";

      const body = "{\"object\":\"whatsapp_business_account\"}";
      const header = crypto
        .createHmac("sha256", "alt-secret")
        .update(body)
        .digest("hex");

      expect(verifyMetaWebhookSignature(body, header)).toBe(true);
    } finally {
      if (originalMetaSecret === undefined) {
        delete process.env.META_APP_SECRET;
      } else {
        process.env.META_APP_SECRET = originalMetaSecret;
      }

      if (originalWhatsAppSecret === undefined) {
        delete process.env.WHATSAPP_APP_SECRET;
      } else {
        process.env.WHATSAPP_APP_SECRET = originalWhatsAppSecret;
      }
    }
  });

  it("rejects a header of the wrong length without throwing", () => {
    // timingSafeEqual would throw on length mismatch — the guard inside
    // the verifier should catch this and return false instead.
    expect(verifyMetaWebhookSignature("{}", "sha256=tooshort")).toBe(false);
  });

  describe("fail-closed when secret is missing", () => {
    const originalSecret = process.env.META_APP_SECRET;
    const originalWhatsAppSecret = process.env.WHATSAPP_APP_SECRET;
    beforeEach(() => {
      delete process.env.META_APP_SECRET;
      delete process.env.WHATSAPP_APP_SECRET;
    });
    afterEach(() => {
      if (originalSecret === undefined) {
        delete process.env.META_APP_SECRET;
      } else {
        process.env.META_APP_SECRET = originalSecret;
      }
      if (originalWhatsAppSecret === undefined) {
        delete process.env.WHATSAPP_APP_SECRET;
      } else {
        process.env.WHATSAPP_APP_SECRET = originalWhatsAppSecret;
      }
    });

    it("rejects even a correctly-formed signature when no secret is configured", () => {
      const body = "{}";
      // Use the original secret to produce the header so we can verify
      // the rejection is solely due to missing config.
      const header = signedHeader(body, originalSecret!);
      expect(verifyMetaWebhookSignature(body, header)).toBe(false);
    });
  });
});

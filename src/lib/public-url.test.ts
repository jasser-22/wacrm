import { describe, expect, it } from "vitest";

import { buildPublicUrl, resolvePublicBaseUrl } from "./public-url";

describe("resolvePublicBaseUrl", () => {
  it("prefers the configured public URL over request headers", () => {
    const request = new Request("http://localhost:3000/api", {
      headers: {
        host: "localhost:3000",
        "x-forwarded-proto": "http",
        "x-forwarded-host": "localhost:3000",
      },
    });

    expect(
      resolvePublicBaseUrl({
        env: { NEXT_PUBLIC_SITE_URL: "https://app.example.com" },
        request,
      }),
    ).toBe("https://app.example.com");
  });

  it("uses the request host as fallback when no explicit public URL is configured", () => {
    const request = new Request("https://localhost/api", {
      headers: { host: "crm.example.com" },
    });

    expect(resolvePublicBaseUrl({ request })).toBe("https://crm.example.com");
  });
});

describe("buildPublicUrl", () => {
  it("builds absolute URLs from a configured base URL", () => {
    expect(
      buildPublicUrl("/join/token", {
        env: { NEXT_PUBLIC_SITE_URL: "https://app.example.com/" },
      }),
    ).toBe("https://app.example.com/join/token");
  });
});

import { describe, expect, it } from "vitest";

import { resolveApiBaseUrl } from "./api-base-url";

describe("resolveApiBaseUrl", () => {
  it("uses the configured address when there is one", () => {
    expect(
      resolveApiBaseUrl({
        configuredUrl: "https://api.example.com",
        isDevelopment: true,
        pageHostname: "192.168.1.10",
      }),
    ).toBe("https://api.example.com");
  });

  it("looks for the server on the computer that serves the page in development", () => {
    expect(
      resolveApiBaseUrl({ isDevelopment: true, pageHostname: "192.168.1.10" }),
    ).toBe("http://192.168.1.10:3000");
  });

  it("keeps localhost outside development", () => {
    expect(
      resolveApiBaseUrl({ isDevelopment: false, pageHostname: "tauri.localhost" }),
    ).toBe("http://localhost:3000");
  });
});

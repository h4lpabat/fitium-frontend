import { afterEach, describe, expect, it, vi } from "vitest";

import { createUniqueId } from "./create-unique-id";

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe("createUniqueId", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("returns a version 4 UUID", () => {
    expect(createUniqueId()).toMatch(UUID_V4);
  });

  // Browsers hide `crypto.randomUUID` on plain http addresses other than
  // localhost, such as a phone opening the app through the local network.
  it("still returns distinct UUIDs when randomUUID is not available", () => {
    const browserCrypto = globalThis.crypto;
    vi.stubGlobal("crypto", {
      getRandomValues: (bytes: Uint8Array<ArrayBuffer>) =>
        browserCrypto.getRandomValues(bytes),
    });

    const uniqueIds = Array.from({ length: 200 }, () => createUniqueId());

    expect(uniqueIds.every((uniqueId) => UUID_V4.test(uniqueId))).toBe(true);
    expect(new Set(uniqueIds).size).toBe(200);
  });
});

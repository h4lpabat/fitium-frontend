import { describe, expect, it } from "vitest";

import {
  getCustomerDisplayName,
  getCustomerFullName,
} from "./customer";

describe("getCustomerDisplayName", () => {
  it("formats an all caps name as a person name", () => {
    expect(
      getCustomerDisplayName({ firstName: "JUAN", lastName: "DE LA PEÑA" }),
    ).toBe("Juan de la Peña");
  });

  it("formats an all lowercase name as a person name", () => {
    expect(
      getCustomerDisplayName({ firstName: "ana maría", lastName: "gómez" }),
    ).toBe("Ana María Gómez");
  });

  it("keeps a mixed case name as written", () => {
    expect(
      getCustomerDisplayName({ firstName: "Ronald", lastName: "McDonald" }),
    ).toBe("Ronald McDonald");
  });

  it("collapses extra whitespace", () => {
    expect(
      getCustomerDisplayName({ firstName: "  Lucía ", lastName: "" }),
    ).toBe("Lucía");
  });
});

describe("getCustomerFullName", () => {
  it("keeps the stored casing for search and sorting", () => {
    expect(
      getCustomerFullName({ firstName: "JUAN", lastName: "DE LA PEÑA" }),
    ).toBe("JUAN DE LA PEÑA");
  });
});

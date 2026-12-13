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

  it("formats each part on its own when only one is single case", () => {
    expect(
      getCustomerDisplayName({ firstName: "Juan", lastName: "PÉREZ" }),
    ).toBe("Juan Pérez");
    expect(
      getCustomerDisplayName({ firstName: "JUAN", lastName: "McDonald" }),
    ).toBe("Juan McDonald");
  });

  it("keeps a leading particle of a single case last name lowercase after the first name", () => {
    expect(
      getCustomerDisplayName({ firstName: "Juan", lastName: "DE LA PEÑA" }),
    ).toBe("Juan de la Peña");
  });

  it("lowercases the leading particle of a mixed case last name after the first name", () => {
    expect(
      getCustomerDisplayName({ firstName: "JUAN", lastName: "De la Hoz" }),
    ).toBe("Juan de la Hoz");
    expect(
      getCustomerDisplayName({ firstName: "juan", lastName: "De La HOZ" }),
    ).toBe("Juan de la Hoz");
  });

  it("formats each word of a mixed case name on its own", () => {
    expect(
      getCustomerDisplayName({ firstName: "maría JOSÉ", lastName: "Pérez gómez" }),
    ).toBe("María José Pérez Gómez");
  });

  it("capitalizes a leading particle when there is no first name", () => {
    expect(
      getCustomerDisplayName({ firstName: "", lastName: "DE LA HOZ" }),
    ).toBe("De la Hoz");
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

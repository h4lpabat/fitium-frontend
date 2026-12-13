import { describe, expect, it } from "vitest";

import { buildGreeting, getGreetingName } from "./greeting-name";

describe("getGreetingName", () => {
  it.each([
    ["  JUAN PABLO PÉREZ ", "Juan"],
    ["maría de la cruz", "María"],
    ["McKenzie López", "McKenzie"],
    ["DE LA HOZ", "De la Hoz"],
    ["JUAN P.", "Juan"],
    ["J.P. MORGAN", "J.P."],
    ["   ", ""],
    [undefined, ""],
    [null, ""],
  ])("returns the greeting name of %j as %j", (rawUserName, expectedName) => {
    expect(getGreetingName(rawUserName)).toBe(expectedName);
  });
});

describe("buildGreeting", () => {
  it.each([
    ["JUAN P.", "Hola, Juan."],
    ["maría de la cruz", "Hola, María."],
    ["DE LA HOZ", "Hola, De la Hoz."],
    ["J.P. MORGAN", "Hola, J.P."],
    ["Ana", "Hola, Ana."],
  ])("greets %j as %j without doubling the final dot", (rawUserName, expectedGreeting) => {
    expect(buildGreeting(rawUserName)).toBe(expectedGreeting);
  });

  it("returns an empty greeting for a blank or missing name", () => {
    expect(buildGreeting("   ")).toBe("");
    expect(buildGreeting(undefined)).toBe("");
  });
});

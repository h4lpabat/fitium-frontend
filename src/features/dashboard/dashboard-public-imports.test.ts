import { describe, expect, it } from "vitest";

import * as dashboardPublicApi from "./index";

/**
 * docs/architecture/frontend-migration.md: a feature never imports another
 * feature's internals, only its public entry point (`@/features/<name>`).
 * Tests are excluded: they may render other features' pages on purpose.
 */
const productionSources = import.meta.glob<string>(
  ["./**/*.{ts,tsx}", "!./**/*.test.{ts,tsx}", "!./test/**"],
  { query: "?raw", import: "default", eager: true },
);

const DEEP_FEATURE_IMPORT_PATTERN = /from "@\/features\/(?!dashboard\/)[a-z-]+\/[^"]+"/g;

describe("dashboard feature imports", () => {
  it("reaches other features only through their public index", () => {
    const deepImports = Object.entries(productionSources).flatMap(([filePath, sourceCode]) =>
      (sourceCode.match(DEEP_FEATURE_IMPORT_PATTERN) ?? []).map(
        (importClause) => `${filePath}: ${importClause}`,
      ),
    );

    expect(Object.keys(productionSources).length).toBeGreaterThan(10);
    expect(deepImports).toEqual([]);
  });

  it("exposes the dashboard page through its public index", () => {
    expect(dashboardPublicApi.Dashboard).toBeTypeOf("function");
  });
});

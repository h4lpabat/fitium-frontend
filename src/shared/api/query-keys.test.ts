import { describe, expect, it } from "vitest";

import { queryKeys } from "@/shared/api/query-keys";

// Must match the keys the app has always used, so cache invalidation does not
// change. Feature constants (PRODUCTS_QUERY_KEY...) are aliases of these.
describe("queryKeys", () => {
  it("categories, plans and memberships", () => {
    expect(queryKeys.categories.all).toEqual(["categories"]);
    expect(queryKeys.plans.all).toEqual(["plans"]);
    expect(queryKeys.memberships.all).toEqual(["memberships"]);
    expect(queryKeys.memberships.directory()).toEqual([
      "memberships",
      "directory",
    ]);
    expect(queryKeys.memberships.directory()).toBe(
      queryKeys.memberships.directory(),
    );
    // Each server filter gets its own cache entry under the directory prefix.
    expect(queryKeys.memberships.directory({ status: "ACTIVE" })).toEqual([
      "memberships",
      "directory",
      { status: "ACTIVE" },
    ]);
  });

  it("products and inventory keep their values and stable prefixes", () => {
    expect(queryKeys.products.all).toEqual(["products"]);
    expect(queryKeys.inventory.all).toEqual(["inventory-movements"]);
    // Same reference: a single source of truth for the invalidation prefix.
    expect(queryKeys.inventory.movements()).toBe(queryKeys.inventory.all);
    expect(queryKeys.inventory.movements({ productId: "p1" })).toEqual([
      "inventory-movements",
      { productId: "p1" },
    ]);
  });

  it("cash-registers keep their values and stable references", () => {
    expect(queryKeys.cashRegisters.all).toEqual(["cash-registers"]);
    expect(queryKeys.cashRegisters.open()).toEqual(["cash-registers", "open"]);
    expect(queryKeys.cashRegisters.open()).toBe(queryKeys.cashRegisters.open());
    expect(queryKeys.cashRegisters.history()).toEqual([
      "cash-registers",
      "history",
    ]);
    expect(queryKeys.cashRegisters.history()).toBe(
      queryKeys.cashRegisters.history(),
    );
    expect(queryKeys.cashRegisters.detail("abc")).toEqual([
      "cash-registers",
      "detail",
      "abc",
    ]);
  });

  it("the shift of a register lives under the cash-registers prefix (sales mutations refresh it)", () => {
    const shiftKey = queryKeys.cashRegisters.shift("register-1");

    expect(shiftKey).toEqual(["cash-registers", "shift", "register-1"]);
    expect(shiftKey.slice(0, queryKeys.cashRegisters.all.length)).toEqual(
      queryKeys.cashRegisters.all,
    );
  });

  it("sales: a stable list prefix and one cache entry per filter", () => {
    expect(queryKeys.sales.all).toEqual(["sales"]);
    expect(queryKeys.sales.list()).toEqual(["sales", "list"]);
    expect(queryKeys.sales.list()).toBe(queryKeys.sales.list());
    expect(queryKeys.sales.list({ startDate: "2026-12-07" })).toEqual([
      "sales",
      "list",
      { startDate: "2026-12-07" },
    ]);
  });

  it("customers: the history and the plain customer never share a cache entry", () => {
    // The customer page caches a CustomerHistory under `detail`; a plain
    // Customer (sale detail) must live under another key (audit C-1).
    expect(queryKeys.customers.detail("c1")).toEqual(["customers", "detail", "c1"]);
    expect(queryKeys.customers.byId("c1")).toEqual(["customers", "by-id", "c1"]);
    expect(queryKeys.customers.byId("c1")).not.toEqual(
      queryKeys.customers.detail("c1"),
    );
  });

  it("sales: one detail entry per sale under the sales prefix", () => {
    expect(queryKeys.sales.detail("s1")).toEqual(["sales", "detail", "s1"]);
  });
  it("dashboard: every widget key lives under the dashboard prefix and carries its filters", () => {
    const range = { startDate: "2026-11-12", endDate: "2026-12-11" };

    expect(queryKeys.dashboard.all).toEqual(["dashboard"]);
    expect(queryKeys.dashboard.summary(range)).toEqual(["dashboard", "summary", range]);
    expect(queryKeys.dashboard.revenue(range, "week")).toEqual([
      "dashboard",
      "revenue",
      range,
      "week",
    ]);
    expect(queryKeys.dashboard.paymentsByMethod(range)).toEqual([
      "dashboard",
      "payments-by-method",
      range,
    ]);
    expect(queryKeys.dashboard.topProducts(range)).toEqual(["dashboard", "top-products", range]);
    expect(queryKeys.dashboard.salesByCategory(range)).toEqual([
      "dashboard",
      "sales-by-category",
      range,
    ]);
    expect(queryKeys.dashboard.newCustomers(range, "month")).toEqual([
      "dashboard",
      "new-customers",
      range,
      "month",
    ]);
    expect(queryKeys.dashboard.memberships(range)).toEqual(["dashboard", "memberships", range]);
    // Stock is a snapshot of today: it never depends on the period.
    expect(queryKeys.dashboard.stock()).toEqual(["dashboard", "stock"]);
  });
});

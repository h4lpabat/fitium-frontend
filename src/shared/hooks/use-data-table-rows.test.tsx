import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  useDataTableRows,
  type SortableDataTableColumn,
} from "@/shared/hooks/use-data-table-rows";

type Member = { id: string; name: string; visits: number };

const members: Member[] = [
  { id: "1", name: "Carla", visits: 10 },
  { id: "2", name: "ana", visits: 2 },
  { id: "3", name: "Bruno", visits: 7 },
  { id: "4", name: "Diego", visits: 1 },
  { id: "5", name: "Elena", visits: 30 },
];

const columns: SortableDataTableColumn<Member>[] = [
  { id: "name", sortable: true, sortValue: (member) => member.name },
  { id: "visits", sortable: true, sortValue: (member) => member.visits },
  { id: "id" },
  { id: "unsortable", sortValue: (member) => member.id },
];

function renderRows(
  options: Partial<Parameters<typeof useDataTableRows<Member>>[0]> = {},
) {
  return renderHook(() =>
    useDataTableRows<Member>({
      rows: members,
      columns,
      searchable: true,
      searchValue: (member) => member.name,
      pageSize: 2,
      ...options,
    }),
  );
}

const ids = (rows: Member[]) => rows.map((member) => member.id);

describe("useDataTableRows", () => {
  it("returns the first page with range and page items", () => {
    const { result } = renderRows();

    expect(ids(result.current.pageRows)).toEqual(["1", "2"]);
    expect(result.current).toMatchObject({
      canSearch: true,
      currentPage: 1,
      pageCount: 3,
      rangeStart: 1,
      rangeEnd: 2,
      totalCount: 5,
      pageItems: [1, 2, 3],
    });
  });

  it("filters case-insensitively and goes back to page 1", () => {
    const { result } = renderRows();

    act(() => result.current.goToPage(3));
    expect(result.current.currentPage).toBe(3);

    act(() => result.current.handleSearch("  AN "));
    expect(result.current.query).toBe("  AN ");
    expect(ids(result.current.pageRows)).toEqual(["2"]);
    expect(result.current.currentPage).toBe(1);
    expect(result.current.totalCount).toBe(1);
  });

  it("ignores the query when search is not enabled", () => {
    const { result } = renderRows({ searchable: false });

    act(() => result.current.handleSearch("ana"));
    expect(result.current.canSearch).toBe(false);
    expect(result.current.totalCount).toBe(5);
  });

  it("toggles text sorting between ascending and descending", () => {
    const { result } = renderRows({ pageSize: 10 });

    act(() => result.current.toggleSort(columns[0]));
    expect(result.current.sort).toEqual({ id: "name", direction: "asc" });
    expect(ids(result.current.pageRows)).toEqual(["2", "3", "1", "4", "5"]);

    act(() => result.current.toggleSort(columns[0]));
    expect(result.current.sort).toEqual({ id: "name", direction: "desc" });
    expect(ids(result.current.pageRows)).toEqual(["5", "4", "1", "3", "2"]);
  });

  it("sorts numbers numerically and restarts ascending on a new column", () => {
    const { result } = renderRows({
      pageSize: 10,
      initialSort: { id: "name", direction: "desc" },
    });

    act(() => result.current.toggleSort(columns[1]));
    expect(result.current.sort).toEqual({ id: "visits", direction: "asc" });
    expect(ids(result.current.pageRows)).toEqual(["4", "2", "3", "1", "5"]);
  });

  it("does not sort columns that are not sortable", () => {
    const { result } = renderRows({ pageSize: 10 });

    act(() => result.current.toggleSort(columns[2]));
    act(() => result.current.toggleSort(columns[3]));
    expect(result.current.sort).toBeNull();
    expect(ids(result.current.pageRows)).toEqual(["1", "2", "3", "4", "5"]);
  });

  it("clamps page navigation to the available pages", () => {
    const { result } = renderRows();

    act(() => result.current.goToPage(99));
    expect(result.current.currentPage).toBe(3);
    expect(ids(result.current.pageRows)).toEqual(["5"]);
    expect(result.current).toMatchObject({ rangeStart: 5, rangeEnd: 5 });

    act(() => result.current.goToPage(-4));
    expect(result.current.currentPage).toBe(1);
  });

  it("reports an empty range without rows", () => {
    const { result } = renderRows({ rows: [] });

    expect(result.current).toMatchObject({
      pageRows: [],
      currentPage: 1,
      pageCount: 1,
      rangeStart: 0,
      rangeEnd: 0,
      totalCount: 0,
    });
  });
});

import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import express from "express";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";

const db = vi.hoisted(() => ({
  household: { findFirst: vi.fn() },
  expense: { findMany: vi.fn() },
  settlement: { findMany: vi.fn() },
  chore: { findMany: vi.fn() },
}));

vi.mock("@common/utils/prisma", () => ({ default: db }));
vi.mock("@src/household-members/householdMember.repo", () => ({
  HouseholdMemberRepo: { isExistingUser: vi.fn() },
}));

import { HouseholdMemberRepo } from "@src/household-members/householdMember.repo";
import householdRouter from "@src/households/household.routes";
import errorHandler from "@common/middlewares/errorHandlder";
import { generateTokens } from "@common/utils/jwtHandler";

const member = { name: "Alice", email: "alice@example.test" };
const recipient = { name: "Bob", email: "bob@example.test" };
const dates = [
  ["before", "2026-11-30T23:59:59.999Z", "h1"],
  ["start", "2026-12-01T00:00:00.000Z", "h1"],
  ["end", "2026-12-31T23:59:59.999Z", "h1"],
  ["after", "2027-01-01T00:00:00.000Z", "h1"],
  ["other", "2026-12-15T12:00:00.000Z", "h2"],
] as const;
const fixtures = dates.map(([id, date, householdId]) => ({
  id,
  householdId,
  date: new Date(date),
}));

type DateFilter = { gte?: Date; lt?: Date };
function selected(where: { householdId: string }, filter?: DateFilter) {
  return fixtures.filter(
    ({ householdId, date }) =>
      householdId === where.householdId &&
      (!filter?.gte || date >= filter.gte) &&
      (!filter?.lt || date < filter.lt),
  );
}

let server: Server;
let endpoint: string;
let token: string;
beforeAll(async () => {
  const app = express();
  app.use("/household", householdRouter);
  app.use(errorHandler);
  server = app.listen(0, "127.0.0.1");
  await new Promise<void>((resolve) => server.once("listening", resolve));
  endpoint = `http://127.0.0.1:${(server.address() as AddressInfo).port}/household/export/h1`;
  token = generateTokens({ userId: "member-1" }).accessToken;
});
afterAll(async () => {
  if (server)
    await new Promise<void>((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve())),
    );
});

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(HouseholdMemberRepo.isExistingUser).mockResolvedValue({
    userId: "member-1",
    householdId: "h1",
    role: "MEMBER",
  } as Awaited<ReturnType<typeof HouseholdMemberRepo.isExistingUser>>);
  db.household.findFirst.mockResolvedValue({
    householdId: "h1",
    name: "Test House",
  });
  db.expense.findMany.mockImplementation(async ({ where }) =>
    selected(where, where.createdAt).map(({ id, date }) => ({
      expenseId: `expense-${id}`,
      description: '=formula,"quoted"',
      amount: 20,
      createdAt: date,
      paidBy: member,
      splits: [],
    })),
  );
  db.settlement.findMany.mockImplementation(async ({ where }) =>
    selected(where, where.createdAt).map(({ id, date }) => ({
      settlementId: `settlement-${id}`,
      amount: 10,
      createdAt: date,
      fromUser: member,
      toUser: recipient,
    })),
  );
  db.chore.findMany.mockImplementation(async ({ where }) =>
    selected(where, where.nextDue).map(({ id, date }) => ({
      choreId: `chore-${id}`,
      description: "Clean",
      nextDue: date,
      assignedTo: member,
      completed: false,
    })),
  );
});

function get(query = "", authorization = token) {
  return fetch(endpoint + query, {
    headers: authorization ? { Authorization: `Bearer ${authorization}` } : {},
  });
}

describe("Date-range ledger export route", () => {
  it("applies the same inclusive UTC bounds to both financial tables and chore due dates", async () => {
    const response = await get(
      "?format=json&startDate=2026-12-01&endDate=2026-12-31",
    );
    expect(response.status).toBe(200);
    const { data } = await response.json();
    expect(
      data.expenses.map((row: { expenseId: string }) => row.expenseId),
    ).toEqual(["expense-start", "expense-end"]);
    expect(
      data.settlements.map((row: { settlementId: string }) => row.settlementId),
    ).toEqual(["settlement-start", "settlement-end"]);
    expect(data.chores.map((row: { choreId: string }) => row.choreId)).toEqual([
      "chore-start",
      "chore-end",
    ]);
    expect(data.dateRange).toEqual({
      startDate: "2026-12-01",
      endDate: "2026-12-31",
      timezone: "UTC",
    });
    const filter = {
      gte: new Date("2026-12-01T00:00:00Z"),
      lt: new Date("2027-01-01T00:00:00Z"),
    };
    expect(db.expense.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { householdId: "h1", createdAt: filter },
      }),
    );
    expect(db.settlement.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { householdId: "h1", createdAt: filter },
      }),
    );
    expect(db.chore.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { householdId: "h1", nextDue: filter },
      }),
    );
  });

  it("exports only filtered CSV rows, preserves quoting and formula protection, and sets a range filename", async () => {
    const response = await get(
      "?format=csv&startDate=2026-12-01&endDate=2026-12-31",
    );
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("text/csv");
    expect(response.headers.get("content-disposition")).toContain(
      "2026-12-01_to_2026-12-31.csv",
    );
    const csv = await response.text();
    for (const type of ["expense", "settlement", "chore"]) {
      expect(csv).toContain(`${type}-start`);
      expect(csv).toContain(`${type}-end`);
      for (const id of ["before", "after", "other"])
        expect(csv).not.toContain(`${type}-${id}`);
    }
    expect(csv).toContain('"\'=formula,""quoted"""');
    expect(csv.split("\r\n")).toHaveLength(7);
  });

  it("preserves unfiltered exports and household isolation", async () => {
    const response = await get();
    expect(response.status).toBe(200);
    const { data } = await response.json();
    expect(data.expenses).toHaveLength(4);
    expect(data.settlements).toHaveLength(4);
    expect(data.chores).toHaveLength(4);
    expect(data).not.toHaveProperty("dateRange");
    for (const query of [
      db.expense.findMany,
      db.settlement.findMany,
      db.chore.findMany,
    ]) {
      expect(query).toHaveBeenCalledWith(
        expect.objectContaining({ where: { householdId: "h1" } }),
      );
    }
  });

  it.each([
    ["?startDate=2026-12-31", ["expense-end", "expense-after"]],
    ["?endDate=2026-12-01", ["expense-before", "expense-start"]],
    ["?startDate=2026-12-01&endDate=2026-12-01", ["expense-start"]],
    ["?startDate=2026-08-01&endDate=2026-08-31", []],
  ])(
    "supports open-ended, same-day and empty ranges (%s)",
    async (query, expected) => {
      const response = await get(query);
      expect(response.status).toBe(200);
      const { data } = await response.json();
      expect(
        data.expenses.map((row: { expenseId: string }) => row.expenseId),
      ).toEqual(expected);
    },
  );

  it.each([
    "?startDate=2026-02-29",
    "?endDate=2026-04-31",
    "?startDate=not-a-date",
    "?startDate=",
    "?startDate=2026-12-02&endDate=2026-12-01",
    "?startDate=2026-12-01&startDate=2026-12-02",
    "?endDate=2026-12-31T12:00:00Z",
    "?format=xml",
    "?format=csv&format=json",
  ])("rejects malformed query before ledger reads (%s)", async (query) => {
    const response = await get(query);
    expect(response.status).toBe(400);
    expect(db.household.findFirst).not.toHaveBeenCalled();
    expect(db.expense.findMany).not.toHaveBeenCalled();
  });

  it("requires authentication and authorized household membership before reading data", async () => {
    expect((await get("?startDate=2026-12-01", "")).status).toBe(401);
    vi.mocked(HouseholdMemberRepo.isExistingUser).mockResolvedValue(null);
    expect((await get("?startDate=2026-12-01")).status).toBe(403);
    expect(db.expense.findMany).not.toHaveBeenCalled();
    expect(db.settlement.findMany).not.toHaveBeenCalled();
  });
});

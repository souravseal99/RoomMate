import { EventEmitter } from "events";
import { afterEach, describe, expect, it, vi } from "vitest";
import { StatusCodes } from "http-status-codes";
import authenticateStreamToken from "@src/events/authenticateStreamToken";
import { HouseholdEventController } from "@src/events/householdEvent.controller";
import { HouseholdEventService } from "@src/events/householdEvent.service";
import { householdEventHub } from "@src/events/householdEventHub";

function mockResponse() {
  const res = new EventEmitter() as EventEmitter & Record<string, unknown>;
  res.status = vi.fn().mockReturnValue(res);
  res.json = vi.fn().mockReturnValue(res);
  res.writeHead = vi.fn().mockReturnValue(res);
  res.flushHeaders = vi.fn();
  res.write = vi.fn().mockReturnValue(true);
  res.writableEnded = false;
  return res;
}

afterEach(() => {
  householdEventHub.clear();
  vi.useRealTimers();
});

describe("HouseholdEventService stream tokens", () => {
  it("verifies a token for its own household only", () => {
    const token = HouseholdEventService.createStreamToken(
      "user-1",
      "household-a",
    );

    expect(
      HouseholdEventService.verifyStreamToken(token, "household-a"),
    ).toEqual({ userId: "user-1" });
    expect(
      HouseholdEventService.verifyStreamToken(token, "household-b"),
    ).toBeNull();
    expect(
      HouseholdEventService.verifyStreamToken("not-a-token", "household-a"),
    ).toBeNull();
  });
});

describe("authenticateStreamToken", () => {
  it("rejects a missing token", () => {
    const req = { params: { householdId: "household-a" }, query: {} };
    const res = mockResponse();
    const next = vi.fn();

    authenticateStreamToken(req as never, res as never, next);

    expect(res.status).toHaveBeenCalledWith(StatusCodes.UNAUTHORIZED);
    expect(next).not.toHaveBeenCalled();
  });

  it("accepts a valid token and binds the user", () => {
    const token = HouseholdEventService.createStreamToken(
      "user-1",
      "household-a",
    );
    const req: Record<string, unknown> = {
      params: { householdId: "household-a" },
      query: { token },
    };
    const res = mockResponse();
    const next = vi.fn();

    authenticateStreamToken(req as never, res as never, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(req.user).toEqual({ userId: "user-1" });
  });
});

describe("HouseholdEventController.stream", () => {
  it("sends SSE headers, forwards household events, and cleans up", () => {
    const req = new EventEmitter() as EventEmitter & Record<string, unknown>;
    req.params = { householdId: "household-a" };
    const res = mockResponse();

    HouseholdEventController.stream(req as never, res as never);

    expect(res.writeHead).toHaveBeenCalledWith(
      StatusCodes.OK,
      expect.objectContaining({
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      }),
    );
    expect(householdEventHub.subscriberCount("household-a")).toBe(1);

    householdEventHub.publish({
      householdId: "household-a",
      action: "CHORE_COMPLETED",
      payload: { choreId: "chore-1", description: "recycling" },
    });
    householdEventHub.publish({
      householdId: "household-b",
      action: "CHORE_COMPLETED",
      payload: { choreId: "chore-2" },
    });

    const writes = (res.write as ReturnType<typeof vi.fn>).mock.calls.map(
      (call) => String(call[0]),
    );
    expect(writes.some((write) => write.includes("event: connected"))).toBe(
      true,
    );
    expect(
      writes.some(
        (write) =>
          write.includes("event: household-mutated") &&
          write.includes("chore-1"),
      ),
    ).toBe(true);
    expect(writes.some((write) => write.includes("chore-2"))).toBe(false);

    req.emit("close");
    expect(householdEventHub.subscriberCount("household-a")).toBe(0);
  });
});

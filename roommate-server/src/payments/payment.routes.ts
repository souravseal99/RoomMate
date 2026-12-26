import { Router, Request, Response, NextFunction } from "express";
import { randomUUID } from "crypto";
import prisma from "@common/utils/prisma";
import ensureAuthenticated from "@src/auth/middlewares/ensureAuthenticated";
import authorizeHousehold from "@src/auth/middlewares/authorizeHousehold";

const router = Router();
const path = "/:householdId";
export function normalizeUpiId(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const id = value.trim().toLowerCase();
  return id.length <= 100 &&
    /^[a-z0-9][a-z0-9._-]{1,63}@[a-z0-9][a-z0-9.-]{1,31}$/.test(id)
    ? id
    : null;
}

const guard = [ensureAuthenticated, authorizeHousehold()];
const wrap =
  (fn: (req: Request, res: Response) => Promise<unknown>) =>
  (req: Request, res: Response, next: NextFunction) => {
    res.setHeader("Cache-Control", "no-store");
    void fn(req, res).catch(next);
  };

router.get(
  path,
  ...guard,
  wrap(async (req, res) => {
    const householdId = String(req.params.householdId);
    const userId = req.user!.userId;
    const entries = await prisma.householdPaymentHandle.findMany({
      where: {
        member: { householdId, household: { members: { some: { userId } } } },
        OR: [{ confirmed: true }, { member: { userId } }],
      },
      select: {
        upiId: true,
        confirmed: true,
        version: true,
        member: { select: { userId: true } },
      },
    });
    return res.json({ entries });
  }),
);

router.put(
  path + "/me",
  ...guard,
  wrap(async (req, res) => {
    const upiId = normalizeUpiId(req.body?.upiId);
    const expected = req.body?.version;
    if (!upiId || (expected !== null && typeof expected !== "string"))
      return res.status(400).json({
        message: "Valid UPI ID and version (null for creation) required",
      });
    const member = await prisma.householdMember.findUnique({
      where: {
        userId_householdId: {
          userId: req.user!.userId,
          householdId: String(req.params.householdId),
        },
      },
    });
    if (!member) return res.sendStatus(403);
    const householdMemberId = member.householdMemberId;
    const version = randomUUID();
    const result =
      expected === null
        ? await prisma.householdPaymentHandle.createMany({
            data: { householdMemberId, upiId, version },
            skipDuplicates: true,
          })
        : await prisma.householdPaymentHandle.updateMany({
            where: { householdMemberId, version: expected },
            data: { upiId, confirmed: false, version },
          });
    if (!result.count)
      return res
        .status(409)
        .json({ message: "Payment entry changed; refresh and retry" });
    return res.json({ upiId, confirmed: false, version });
  }),
);

router.post(
  path + "/me/confirm",
  ...guard,
  wrap(async (req, res) => {
    if (typeof req.body?.version !== "string") return res.sendStatus(400);
    const version = randomUUID();
    const result = await prisma.householdPaymentHandle.updateMany({
      where: {
        member: {
          userId: req.user!.userId,
          householdId: String(req.params.householdId),
        },
        version: req.body.version,
      },
      data: { confirmed: true, version },
    });
    if (!result.count) return res.sendStatus(409);
    return res.json({ confirmed: true, version });
  }),
);

router.delete(
  path + "/me",
  ...guard,
  wrap(async (req, res) => {
    if (typeof req.body?.version !== "string") return res.sendStatus(400);
    const result = await prisma.householdPaymentHandle.deleteMany({
      where: {
        member: {
          userId: req.user!.userId,
          householdId: String(req.params.householdId),
        },
        version: req.body.version,
      },
    });
    if (!result.count) return res.sendStatus(409);
    return res.sendStatus(204);
  }),
);

export default router;

import { Router } from "express";
import ensureAuthenticated from "@src/auth/middlewares/ensureAuthenticated";
import authorizeHousehold from "@src/auth/middlewares/authorizeHousehold";
import authenticateStreamToken from "@src/events/authenticateStreamToken";
import { HouseholdEventController } from "@src/events/householdEvent.controller";

const householdEventRouter = Router();

householdEventRouter.get(
  "/token/:householdId",
  ensureAuthenticated,
  authorizeHousehold(),
  HouseholdEventController.createStreamToken,
);

householdEventRouter.get(
  "/stream/:householdId",
  authenticateStreamToken,
  authorizeHousehold(),
  HouseholdEventController.stream,
);

export default householdEventRouter;

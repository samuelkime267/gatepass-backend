import { Router } from "express";
import { authenticate, requireApprovedOrganization, requireRole } from "@/middleware/auth";
import {
  addTicketTierController,
  createEventController,
  getOrgEventController,
  listOrgEventsController,
  updateEventController,
  updateTicketTierController,
  uploadEventMediaController,
} from "@/controllers/event";

export const orgEventRoutes = Router();

orgEventRoutes.use(
  authenticate,
  requireRole("ORG_OWNER", "ORG_MANAGER"),
  requireApprovedOrganization(),
);

orgEventRoutes.post("/upload", uploadEventMediaController);
orgEventRoutes.post("/", createEventController);
orgEventRoutes.get("/", listOrgEventsController);
orgEventRoutes.get("/:eventId", getOrgEventController);
orgEventRoutes.patch("/:eventId", updateEventController);
orgEventRoutes.post("/:eventId/tiers", addTicketTierController);
orgEventRoutes.patch("/:eventId/tiers/:tierId", updateTicketTierController);

import { Router } from "express";
import { getPublicEventController, listPublicEventsController } from "@/controllers/event";

export const eventRoutes = Router();

eventRoutes.get("/", listPublicEventsController);
eventRoutes.get("/:eventId", getPublicEventController);

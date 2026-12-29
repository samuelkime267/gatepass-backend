import { Router } from "express";
import { acceptInviteController, verifyInviteController } from "@/controllers/invite";
export const inviteRoutes = Router();

inviteRoutes.get("/verify", verifyInviteController);
inviteRoutes.post("/accept", acceptInviteController);

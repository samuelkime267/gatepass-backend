import { Router } from "express";
import { authenticate, requireRole } from "@/middleware/auth";
import {
  createAdminInviteController,
  listAdminInvitesController,
  listOrganizationsController,
  listAuditLogsController,
  revokeAdminInviteController,
  updateOrganizationStatusController,
} from "@/controllers/admin";
import { globalRateLimiter } from "@/middleware/rateLimit";

export const adminRoutes = Router();

adminRoutes.use(globalRateLimiter, authenticate, requireRole("ADMIN"));

adminRoutes.get("/organizations", listOrganizationsController);
adminRoutes.patch("/organizations/:orgId/status", updateOrganizationStatusController);

adminRoutes.post("/invites", createAdminInviteController);
adminRoutes.get("/invites", listAdminInvitesController);
adminRoutes.delete("/invites/:inviteId", revokeAdminInviteController);
adminRoutes.get("/audit-logs", listAuditLogsController);

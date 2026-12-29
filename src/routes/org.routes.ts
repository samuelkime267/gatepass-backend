import { Router } from "express";
import { authenticate, requireApprovedOrganization, requireRole } from "@/middleware/auth";
import {
  createOrgInviteController,
  listOrgInvitesController,
  listOrgStaffController,
  registerOrgController,
  removeOrgStaffController,
  revokeOrgInviteController,
  updateOrgStaffRoleController,
} from "@/controllers/org";
export const orgRoutes = Router();

orgRoutes.post("/register", registerOrgController);

orgRoutes.use(authenticate, requireRole("ORG_OWNER", "ORG_MANAGER", "GATE_STAFF"));

orgRoutes.post(
  "/invites",
  requireRole("ORG_OWNER", "ORG_MANAGER"),
  requireApprovedOrganization(),
  createOrgInviteController,
);
orgRoutes.get(
  "/invites",
  requireRole("ORG_OWNER", "ORG_MANAGER"),
  requireApprovedOrganization(),
  listOrgInvitesController,
);
orgRoutes.delete(
  "/invites/:inviteId",
  requireRole("ORG_OWNER", "ORG_MANAGER"),
  requireApprovedOrganization(),
  revokeOrgInviteController,
);

orgRoutes.get(
  "/staff",
  requireRole("ORG_OWNER", "ORG_MANAGER"),
  requireApprovedOrganization(),
  listOrgStaffController,
);
orgRoutes.patch(
  "/staff/:userId/role",
  requireRole("ORG_OWNER", "ORG_MANAGER"),
  requireApprovedOrganization(),
  updateOrgStaffRoleController,
);
orgRoutes.delete(
  "/staff/:userId",
  requireRole("ORG_OWNER", "ORG_MANAGER"),
  requireApprovedOrganization(),
  removeOrgStaffController,
);

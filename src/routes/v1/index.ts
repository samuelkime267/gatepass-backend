import { Router } from "express";
import { authRoutes } from "@/routes/auth.routes";
import { adminRoutes } from "@/routes/admin.routes";
import { orgRoutes } from "@/routes/org.routes";
import { orgEventRoutes } from "@/routes/orgEvent.routes";
import { inviteRoutes } from "@/routes/invite.routes";
import { eventRoutes } from "@/routes/event.routes";
import { checkoutRoutes } from "@/routes/checkout.routes";

export const v1Router = Router();

// Canonical v1 resource routes (plural/kebab-case where applicable)
v1Router.use("/auth", authRoutes);
v1Router.use("/admin", adminRoutes);
v1Router.use("/organizations", orgRoutes);
v1Router.use("/organizations/events", orgEventRoutes);
v1Router.use("/invites", inviteRoutes);
v1Router.use("/events", eventRoutes);
v1Router.use("/checkout", checkoutRoutes); // workflow endpoints (OTP/reserve/payment)
v1Router.use("/reservations", checkoutRoutes); // alias for REST resource naming

import { Router } from "express";
import { paystackWebhookController } from "@/controllers/webhook";

export const webhookRoutes = Router();

webhookRoutes.post("/paystack", paystackWebhookController);

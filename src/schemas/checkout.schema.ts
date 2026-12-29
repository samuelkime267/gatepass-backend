import { z } from "zod";

export const checkoutOtpRequestSchema = z.object({
  email: z
    .string()
    .trim()
    .email()
    .transform((v) => v.toLowerCase()),
});

export const checkoutOtpVerifySchema = z.object({
  email: z
    .string()
    .trim()
    .email()
    .transform((v) => v.toLowerCase()),
  otp: z.string().trim().min(4).max(10),
});

export const reserveCheckoutSchema = z.object({
  eventId: z.number().int().positive(),
  buyerName: z.string().trim().min(1).max(120),
  buyerEmail: z
    .string()
    .trim()
    .email()
    .transform((v) => v.toLowerCase()),
  buyerPhone: z.string().trim().min(5).max(40),
  items: z
    .array(
      z.object({
        ticketTypeId: z.number().int().positive(),
        quantity: z.number().int().min(1), // stock units
      }),
    )
    .min(1),
});

export const paymentInitSchema = z.object({
  orderId: z.number().int().positive(),
  callbackUrl: z.string().url().optional(),
});

export type ReserveCheckoutInput = z.infer<typeof reserveCheckoutSchema>;
export type PaymentInitInput = z.infer<typeof paymentInitSchema>;

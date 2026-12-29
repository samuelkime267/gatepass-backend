import { z } from "zod";

export const ticketTierInputSchema = z.object({
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().max(1000).optional().nullable(),
  price: z.number().int().min(0), // kobo
  totalQuantity: z.number().int().min(0),
  ticketsPerUnit: z.number().int().min(1).default(1), // group stock unit size, e.g. 5 for "Table for Five"
  purchaseLimit: z.number().int().min(1).optional().nullable(),
  currency: z.string().trim().length(3).default("NGN"),
});

export const createEventSchema = z
  .object({
    name: z.string().trim().min(2).max(200),
    description: z.string().trim().max(5000).optional().nullable(),
    venue: z.string().trim().min(1).max(300),
    state: z.string().trim().min(1).max(100),
    country: z.string().trim().min(2).max(2).default("NG"),
    startTime: z.coerce.date(),
    endTime: z.coerce.date(),
    salesCloseAt: z.coerce.date(),
    isHighDemand: z.boolean().default(false),
    isPublished: z.boolean().default(false),
    coverImageUrl: z.string().url().optional().nullable(),
    ticketTiers: z.array(ticketTierInputSchema).min(1),
  })
  .superRefine((val, ctx) => {
    if (val.endTime < val.startTime) {
      ctx.addIssue({
        code: "custom",
        path: ["endTime"],
        message: "endTime must be after startTime",
      });
    }
    if (val.salesCloseAt > val.endTime) {
      ctx.addIssue({
        code: "custom",
        path: ["salesCloseAt"],
        message: "salesCloseAt must be <= endTime",
      });
    }
    // salesCloseAt must not be past event date is covered by <= endTime; also should not be in past on create?
    // "salesCloseAt (must be <= endDate and not past event date)" - interpreted as not after event.
  });

export const updateEventSchema = z
  .object({
    name: z.string().trim().min(2).max(200).optional(),
    description: z.string().trim().max(5000).optional().nullable(),
    // venue/location is LOCKED after creation/sales start - omitted intentionally
    startTime: z.coerce.date().optional(),
    endTime: z.coerce.date().optional(),
    salesCloseAt: z.coerce.date().optional(),
    isHighDemand: z.boolean().optional(),
    isPublished: z.boolean().optional(),
    coverImageUrl: z.string().url().optional().nullable(),
  })
  .superRefine((val, ctx) => {
    if (val.startTime && val.endTime && val.endTime < val.startTime) {
      ctx.addIssue({
        code: "custom",
        path: ["endTime"],
        message: "endTime must be after startTime",
      });
    }
    if (val.salesCloseAt && val.endTime && val.salesCloseAt > val.endTime) {
      ctx.addIssue({
        code: "custom",
        path: ["salesCloseAt"],
        message: "salesCloseAt must be <= endTime",
      });
    }
  });

export const updateTicketTierSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  description: z.string().trim().max(1000).optional().nullable(),
  price: z.number().int().min(0).optional(),
  totalQuantity: z.number().int().min(0).optional(),
  purchaseLimit: z.number().int().min(1).optional().nullable(),
  isActive: z.boolean().optional(), // ignored/no-op in schema; handled by soft delete endpoint if needed
});

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
export type TicketTierInput = z.infer<typeof ticketTierInputSchema>;
export type UpdateTicketTierInput = z.infer<typeof updateTicketTierSchema>;

import type { Request, Response } from "express";
import { parseBody } from "@/utilities/validate";
import { orgRegisterSchema } from "@/schemas/org.schema";
import { registerOrganization } from "@/services/org";

export async function registerOrgController(req: Request, res: Response) {
  const parsed = parseBody(orgRegisterSchema, req.body);
  if (!parsed.success)
    return res.status(422).json({ success: false, error: { message: parsed.message } });
  const result = await registerOrganization(parsed.data);
  return res.status(201).json({
    success: true,
    data: {
      organization: result.organization,
      owner: { id: result.user.id, email: result.user.email, role: result.user.role },
    },
  });
}

import type { Request, Response } from "express";
import { getCloudinary } from "@/lib/cloudinary";

export async function uploadEventMediaController(req: Request, res: Response) {
  const body = req.body as { dataUrl?: unknown; imageUrl?: unknown; folder?: unknown };
  const source =
    typeof body.dataUrl === "string"
      ? body.dataUrl
      : typeof body.imageUrl === "string"
        ? body.imageUrl
        : null;
  if (!source) {
    return res
      .status(400)
      .json({ success: false, error: { message: "dataUrl or imageUrl is required" } });
  }
  const folder = typeof body.folder === "string" ? body.folder : "gatepass/events";
  const result = await getCloudinary().uploader.upload(source, { folder, resource_type: "image" });
  return res
    .status(201)
    .json({ success: true, data: { url: result.secure_url, publicId: result.public_id } });
}

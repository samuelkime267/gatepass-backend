import { v2 as cloudinary } from "cloudinary";
import { env } from "@/config";

let configured = false;

export function getCloudinary() {
  if (!configured) {
    if (!env.CLOUDINARY_CLOUD_NAME || !env.CLOUDINARY_API_KEY || !env.CLOUDINARY_API_SECRET) {
      throw Object.assign(new Error("Cloudinary is not configured"), { statusCode: 500 });
    }
    cloudinary.config({
      cloud_name: env.CLOUDINARY_CLOUD_NAME,
      api_key: env.CLOUDINARY_API_KEY,
      api_secret: env.CLOUDINARY_API_SECRET,
      secure: true,
    });
    configured = true;
  }
  return cloudinary;
}

export async function uploadImage(input: { filePath: string; folder?: string }) {
  const result = await getCloudinary().uploader.upload(input.filePath, {
    folder: input.folder ?? "gatepass/events",
    resource_type: "image",
  });
  return { url: result.secure_url, publicId: result.public_id };
}

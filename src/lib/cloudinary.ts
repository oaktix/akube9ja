import { v2 as cloudinary, UploadApiResponse } from "cloudinary";

// Initialize Cloudinary with environment variables
cloudinary.config({
  cloud_name: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || "",
  api_key: process.env.CLOUDINARY_API_KEY || "",
  api_secret: process.env.CLOUDINARY_API_SECRET || "",
  secure: true,
});

export interface UploadResult {
  success: boolean;
  url: string;
  publicId?: string;
  error?: string;
}

export async function uploadImageToCloudinary(
  fileBase64OrUrl: string,
  folder = "akube9ja/listings"
): Promise<UploadResult> {
  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  // If Cloudinary keys are configured in .env.local, upload directly to Cloudinary
  if (cloudName && apiKey && apiSecret) {
    try {
      const response: UploadApiResponse = await cloudinary.uploader.upload(fileBase64OrUrl, {
        folder,
        resource_type: "image",
        transformation: [
          { quality: "auto", fetch_format: "auto" }, // Automatic WebP/AVIF compression
          { width: 1400, crop: "limit" }, // High definition but reasonable size
        ],
      });

      return {
        success: true,
        url: response.secure_url,
        publicId: response.public_id,
      };
    } catch (err: any) {
      console.error("Cloudinary upload failed, falling back to local handler:", err);
      return {
        success: false,
        url: fileBase64OrUrl,
        error: err?.message || "Cloudinary upload error",
      };
    }
  }

  // Graceful fallback when user is still setting up their credentials
  // Returns clean image reference or provided base64
  return {
    success: true,
    url: fileBase64OrUrl.startsWith("data:")
      ? fileBase64OrUrl // Keep base64 or fallback
      : fileBase64OrUrl,
  };
}

export default cloudinary;


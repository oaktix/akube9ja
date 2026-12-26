import { NextResponse } from "next/server";
import { uploadImageToCloudinary } from "@/lib/cloudinary";
import { requireUser } from "@/lib/apiAuth";

const FOLDERS = ["akube9ja/listings", "akube9ja/avatars"];
const MAX_BYTES = 5 * 1024 * 1024;
const IMAGE_DATA_URL = /^data:image\/(jpeg|png|webp|gif|heic|heif);base64,([A-Za-z0-9+/=\s]+)$/;

/** POST - uploads one image, as JSON { image: dataUrl, folder } or multipart { file, folder }. */
export async function POST(request: Request) {
  try {
    const auth = await requireUser();
    if (auth.response) return auth.response;

    let image: unknown;
    let folder: unknown;
    if ((request.headers.get("content-type") || "").includes("multipart/form-data")) {
      const form = await request.formData();
      const file = form.get("file");
      folder = form.get("folder");
      if (file instanceof File && file.size <= MAX_BYTES) {
        image = `data:${file.type};base64,${Buffer.from(await file.arrayBuffer()).toString("base64")}`;
      } else if (file instanceof File) {
        return NextResponse.json({ success: false, error: "Images must be 5MB or smaller." }, { status: 413 });
      }
    } else {
      ({ image, folder } = await request.json());
    }

    const match = typeof image === "string" ? image.match(IMAGE_DATA_URL) : null;
    if (!match) {
      return NextResponse.json({ success: false, error: "Please upload a JPG, PNG or WebP image." }, { status: 400 });
    }
    if (match[2].length * 0.75 > MAX_BYTES) {
      return NextResponse.json({ success: false, error: "Images must be 5MB or smaller." }, { status: 413 });
    }

    const target = FOLDERS.includes(String(folder)) ? String(folder) : FOLDERS[0];
    const result = await uploadImageToCloudinary(image as string, target);
    return NextResponse.json(result, { status: result.success ? 200 : 502 });
  } catch (err) {
    console.error("POST /api/upload error:", err);
    return NextResponse.json({ success: false, error: "Something went wrong. Please try again." }, { status: 500 });
  }
}

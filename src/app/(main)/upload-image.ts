import { upload } from "@vercel/blob/client";

export function uploadImage(image: File) {
  return upload(image.name, image, {
    access: "public",
    contentType: image.type || undefined,
    handleUploadUrl: "/image/upload",
  });
}

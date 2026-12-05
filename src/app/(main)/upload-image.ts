import { uploadPresigned } from "@vercel/blob/client";

export function uploadImage(image: File) {
  return uploadPresigned(image.name, image, {
    access: "public",
    contentType: image.type || undefined,
    handleUploadUrl: "/image/upload",
  });
}
export type uploadImage = typeof uploadImage;

/** The API keeps at most 2,000,000 characters of image data; anything longer is cut off. */
const maxImageDataLength = 1_900_000;
const maxImageSide = 1200;

export function readFileAsDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("That file could not be read. Choose another one."));
    reader.onerror = () => reject(new Error("That file could not be read. Choose another one."));
    reader.readAsDataURL(file);
  });
}

/** Shrinks a book photo to a JPEG that fits within the API's image limit. */
export async function readPhotoAsDataUrl(file: File) {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error("That photo could not be opened. Choose another JPG, PNG, or WebP.");
  }
  const scale = Math.min(1, maxImageSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("This browser could not prepare the photo.");
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  for (const quality of [0.85, 0.7, 0.5]) {
    const dataUrl = canvas.toDataURL("image/jpeg", quality);
    if (dataUrl.length <= maxImageDataLength) return dataUrl;
  }
  throw new Error("That photo is too detailed to upload. Choose a smaller one.");
}

export function isAcceptedProof(file: File) {
  return ["image/jpeg", "image/png", "application/pdf"].includes(file.type) && file.size <= 5 * 1024 * 1024;
}

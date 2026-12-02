import { putBytes } from "./storage";

const MAX_SIDE = 720;
const MAX_BYTES = 45_000; // keeps the listing transaction cheap when there is no storage endpoint

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("That file is not a readable image.")); };
    img.src = url;
  });
}

function toBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not process the image."))), "image/jpeg", quality),
  );
}

/** Shrinks a photo to a small JPEG so it can travel inside the listing. */
export async function compressImage(file: File): Promise<Blob> {
  if (!file.type.startsWith("image/")) throw new Error("Please choose an image file.");
  const img = await loadImage(file);
  let scale = Math.min(1, MAX_SIDE / Math.max(img.width, img.height));
  for (let attempt = 0; attempt < 6; attempt++) {
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(img.width * scale));
    canvas.height = Math.max(1, Math.round(img.height * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Could not process the image.");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    for (const q of [0.8, 0.65, 0.5]) {
      const blob = await toBlob(canvas, q);
      if (blob.size <= MAX_BYTES) return blob;
    }
    scale *= 0.75;
  }
  throw new Error("This image is too detailed to compress. Try a different photo.");
}

function bytesToBase64(bytes: Uint8Array): string {
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

/** Returns a URI for the image: the storage endpoint if one is set, otherwise an inline data URI. */
export async function imageToUri(file: File): Promise<string> {
  const blob = await compressImage(file);
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const remote = await putBytes(bytes, "image/jpeg");
  if (remote) return remote;
  return `data:image/jpeg;base64,${bytesToBase64(bytes)}`;
}

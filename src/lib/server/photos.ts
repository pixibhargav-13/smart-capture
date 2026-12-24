import { randomUUID } from "crypto";
import { ApiError, db } from "./db";

const BUCKET = "captures";
const RETENTION_DAYS = 14; // keeps photos within Supabase's 1 GB free storage
const EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/heic": "heic", "image/heif": "heif",
};

/** Store a data URL photo and return its path */
export async function savePhoto(dataUrl: string): Promise<string> {
  const match = /^data:([^;,]+);base64,/.exec(dataUrl);
  const extension = match && EXTENSIONS[match[1]];
  if (!match || !extension) throw new ApiError(400, "Unsupported photo type");

  const path = `${new Date().toISOString().slice(0, 10)}/${randomUUID()}.${extension}`;
  const { error } = await db().storage.from(BUCKET).upload(
    path, Buffer.from(dataUrl.slice(match[0].length), "base64"), { contentType: match[1] }
  );
  if (error) throw error;
  return path;
}

export async function deletePhotos(paths: string[]): Promise<void> {
  const { error } = await db().storage.from(BUCKET).remove(paths);
  if (error) throw error;
}

/** A short-lived link to a private photo */
export async function photoUrl(path: string): Promise<string> {
  const { data, error } = await db().storage.from(BUCKET).createSignedUrl(path, 60);
  if (error) throw error;
  return data.signedUrl;
}

/** Delete photos past the retention period; their readings are kept. Never throws. */
export async function deleteOldPhotos(): Promise<void> {
  try {
    const cutoff = new Date(Date.now() - RETENTION_DAYS * 86_400_000).toISOString();
    const { data, error } = await db()
      .from("production_entries")
      .select("id, photo_path")
      .not("photo_path", "is", null)
      .lt("created_at", cutoff)
      .limit(100);
    if (error) throw error;
    if (!data.length) return;
    await deletePhotos(data.map((e) => e.photo_path));
    const { error: updateError } = await db()
      .from("production_entries")
      .update({ photo_path: null })
      .in("id", data.map((e) => e.id));
    if (updateError) throw updateError;
  } catch (err) {
    console.error("Photo clean-up failed:", err);
  }
}

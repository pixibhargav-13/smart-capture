import { NextRequest } from "next/server";
import { db, handle, list, numberOrNull, text, textOrNull, toCamel, toRow, unwrap } from "@/lib/server/db";
import { deleteOldPhotos, deletePhotos, savePhoto } from "@/lib/server/photos";

export const dynamic = "force-dynamic";

const FIELDS = {
  machineId: text,
  machineName: text,
  operatorName: text,
  capturedAt: text,
  partsCount: numberOrNull,
  partGoal: numberOrNull,
  cycleTimeSeconds: numberOrNull,
  cycleTime: textOrNull,
  runTime: textOrNull,
  programTime: textOrNull,
  programRemainder: textOrNull,
  programProgressPercent: numberOrNull,
  programNumber: textOrNull,
  toolNumber: textOrNull,
  machineMode: textOrNull,
  axisPositions: list,
  machineCoordinates: list,
  distToGo: list,
  spindleSpeed: textOrNull,
  spindleSpeedSet: textOrNull,
  feedRate: textOrNull,
  warnings: textOrNull,
  displayReadable: Boolean,
  ocrData: textOrNull,
};

// Everything but ocr_data, a copy of the readings kept for audit that would double the size of the list
const LIST_COLUMNS = `id, photo_path, created_at, ${Object.keys(FIELDS)
  .filter((f) => f !== "ocrData")
  .map((f) => f.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`))
  .join(", ")}`;

function present({ photo_path, ...row }: Record<string, unknown>) {
  return { ...toCamel(row), captureImage: photo_path ? `/api/production/${row.id}/photo` : null };
}

export const GET = (request: NextRequest) =>
  handle(async () => {
    const limit = Math.min(Math.max(Number(request.nextUrl.searchParams.get("limit")) || 100, 1), 1000);
    const rows = unwrap(
      await db().from("production_entries").select(LIST_COLUMNS).order("captured_at", { ascending: false }).limit(limit)
    ) as unknown as Record<string, unknown>[];
    return { entries: rows.map(present) };
  });

export const POST = (request: NextRequest) =>
  handle(async () => {
    const body = await request.json();
    const row = toRow(body, FIELDS);
    const photo_path = typeof body.captureImage === "string" ? await savePhoto(body.captureImage) : null;
    let entry;
    try {
      entry = unwrap(await db().from("production_entries").insert({ ...row, photo_path }).select().single());
    } catch (err) {
      if (photo_path) await deletePhotos([photo_path]).catch(() => {});
      throw err;
    }
    await deleteOldPhotos();
    return present(entry);
  }, 201);

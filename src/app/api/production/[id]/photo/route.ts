import { NextRequest, NextResponse } from "next/server";
import { ApiError, db, handle, unwrap } from "@/lib/server/db";
import { photoUrl } from "@/lib/server/photos";

export const GET = (_request: NextRequest, { params }: { params: { id: string } }) =>
  handle(async () => {
    const entry = unwrap(await db().from("production_entries").select("photo_path").eq("id", params.id).single());
    if (!entry.photo_path) throw new ApiError(404, "Photo not found");
    return NextResponse.redirect(await photoUrl(entry.photo_path), { headers: { "Cache-Control": "no-store" } });
  });

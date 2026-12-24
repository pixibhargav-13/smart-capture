import { NextRequest } from "next/server";
import { db, handle, numberOrNull, text, toCamel, toRow, unwrap } from "@/lib/server/db";

export const dynamic = "force-dynamic";

const FIELDS = { captureIntervalMinutes: numberOrNull, captureWindowMinutes: numberOrNull, companyName: text };

export const GET = () =>
  handle(async () => toCamel(unwrap(await db().from("settings").select().eq("id", 1).single())));

export const PUT = (request: NextRequest) =>
  handle(async () => {
    const row = toRow(await request.json(), FIELDS);
    return toCamel(unwrap(await db().from("settings").update(row).eq("id", 1).select().single()));
  });

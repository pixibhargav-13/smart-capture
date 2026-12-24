import { NextRequest } from "next/server";
import { db, handle, text, textOrNull, toCamel, toRow, unwrap } from "./db";

type Fields = Record<string, (v: unknown) => unknown>;

const RESOURCES = {
  locations: {
    fields: { name: text, description: text } as Fields,
    select: "*",
    order: { column: "name", ascending: true },
  },
  employees: {
    fields: { name: text, email: (v: unknown) => text(v).toLowerCase(), phone: text } as Fields,
    select: "*, machines(id)",
    order: { column: "created_at", ascending: false },
  },
  machines: {
    fields: { name: text, type: text, locationId: textOrNull, operatorId: textOrNull, status: text, lastUpdate: text } as Fields,
    select: "*",
    order: { column: "created_at", ascending: false },
  },
};

function present({ machines, ...row }: Record<string, unknown>) {
  const item = toCamel(row);
  // Which machines an employee runs is worked out from the machines table
  if (Array.isArray(machines)) item.assignedMachines = machines.map((m: { id: string }) => m.id);
  return item;
}

type Context = { params: { id: string } };

/** GET (list) and POST for /api/<table> */
export function collection(table: keyof typeof RESOURCES) {
  const { fields, select, order } = RESOURCES[table];
  return {
    GET: () =>
      handle(async () => {
        const rows = unwrap(
          await db().from(table).select(select).order(order.column, { ascending: order.ascending }).order("name")
        ) as unknown as Record<string, unknown>[];
        return rows.map(present);
      }),
    POST: (request: NextRequest) =>
      handle(async () => {
        const row = toRow(await request.json(), fields);
        return present(unwrap(await db().from(table).insert(row).select().single()));
      }, 201),
  };
}

/** PUT and DELETE for /api/<table>/<id> */
export function item(table: keyof typeof RESOURCES) {
  const { fields } = RESOURCES[table];
  return {
    PUT: (request: NextRequest, { params }: Context) =>
      handle(async () => {
        const row = toRow(await request.json(), fields);
        return present(unwrap(await db().from(table).update(row).eq("id", params.id).select().single()));
      }),
    DELETE: (_request: NextRequest, { params }: Context) =>
      handle(async () => {
        unwrap(await db().from(table).delete().eq("id", params.id).select("id").single());
        return { message: "Deleted" };
      }),
  };
}

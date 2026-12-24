import { collection } from "@/lib/server/crud";

export const dynamic = "force-dynamic";
export const { GET, POST } = collection("locations");

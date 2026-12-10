"use server";
import { headers } from "next/headers";
import { submitVisitRequest, type VisitRequestState } from "@/lib/visit-request";

export async function sendVisitRequest(_state: VisitRequestState, form: FormData): Promise<VisitRequestState> {
  const requestHeaders = await headers();
  const ip = (requestHeaders.get("x-forwarded-for")?.split(",")[0] || requestHeaders.get("x-real-ip") || "unknown").trim().slice(0,100);
  let items: unknown;
  try { items = JSON.parse(String(form.get("items") || "{}")); } catch { items = null; }
  return submitVisitRequest({...Object.fromEntries(form),items},ip);
}

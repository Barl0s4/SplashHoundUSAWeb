"use server";

import { redirect } from "next/navigation";

import { destroySession } from "../lib/session.ts";

export async function signOut(): Promise<void> {
  await destroySession();
  redirect("/admin/login");
}

"use server";
import { cookies } from "next/headers";
import { cookieVisto } from "@/lib/alertas";
import { sessaoAtual } from "@/lib/auth";

export async function marcarAlertasVistos(escopo: string) {
  if (!(await sessaoAtual())) return;
  (await cookies()).set(cookieVisto(escopo), new Date().toISOString(), { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 60 });
}

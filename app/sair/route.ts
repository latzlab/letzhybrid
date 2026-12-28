import { redirect } from "next/navigation";
import { esquecerAtleta } from "@/lib/sessao";

export async function GET() {
  await esquecerAtleta();
  redirect("/");
}

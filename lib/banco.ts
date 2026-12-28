import "server-only";
import { neon } from "@neondatabase/serverless";

if (!process.env.DATABASE_URL) throw new Error("Falta DATABASE_URL no .env.local");
export const sql = neon(process.env.DATABASE_URL);

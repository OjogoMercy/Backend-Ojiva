import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaPg } from "@prisma/adapter-pg";
import { neonConfig } from "@neondatabase/serverless";
import { PrismaClient } from "@prisma/client";
import ws from "ws";
import { env } from "./src/config/env";

neonConfig.webSocketConstructor = ws;

// Neon needs its own driver; any other Postgres (local, CI) uses node-postgres.
const isNeon = new URL(env.databaseUrl).hostname.endsWith(".neon.tech");
const adapter = isNeon
  ? new PrismaNeon({ connectionString: env.databaseUrl })
  : new PrismaPg({ connectionString: env.databaseUrl });

export const prisma = new PrismaClient({ adapter });

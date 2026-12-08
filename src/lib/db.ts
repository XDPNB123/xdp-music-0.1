import { PrismaClient } from "@prisma/client";
const globalDB = globalThis as typeof globalThis & {
  soundroomDB?: PrismaClient;
};
export const db = globalDB.soundroomDB ?? new PrismaClient();
if (process.env.NODE_ENV !== "production") globalDB.soundroomDB = db;

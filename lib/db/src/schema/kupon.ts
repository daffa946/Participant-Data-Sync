import { pgTable, serial, integer, varchar, timestamp, date } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { pesertaTable } from "./peserta";

export const jenisKuponEnum = ["makan_malam", "sahur"] as const;
export const statusKuponEnum = ["belum_diambil", "sudah_diambil"] as const;

export const kuponTable = pgTable("kupon", {
  id: serial("id").primaryKey(),
  pesertaId: integer("peserta_id").notNull().references(() => pesertaTable.id, { onDelete: "cascade" }),
  tanggal: date("tanggal").notNull(),
  jenisKupon: varchar("jenis_kupon", { length: 20 }).notNull().$type<typeof jenisKuponEnum[number]>(),
  statusKupon: varchar("status_kupon", { length: 20 }).notNull().default("belum_diambil").$type<typeof statusKuponEnum[number]>(),
  waktuPengambilan: timestamp("waktu_pengambilan"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertKuponSchema = createInsertSchema(kuponTable).omit({
  id: true,
  createdAt: true,
});

export type InsertKupon = z.infer<typeof insertKuponSchema>;
export type Kupon = typeof kuponTable.$inferSelect;

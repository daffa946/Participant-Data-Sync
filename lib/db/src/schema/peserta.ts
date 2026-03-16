import { pgTable, text, serial, timestamp, varchar } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const pesertaTable = pgTable("peserta", {
  id: serial("id").primaryKey(),
  nama: varchar("nama", { length: 255 }).notNull(),
  nomorPeserta: varchar("nomor_peserta", { length: 50 }).notNull().unique(),
  nomorHp: varchar("nomor_hp", { length: 20 }).notNull(),
  alamat: text("alamat").notNull(),
  nfcUid: varchar("nfc_uid", { length: 100 }),
  qrCode: varchar("qr_code", { length: 100 }).notNull().unique(),
  catatan: text("catatan"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertPesertaSchema = createInsertSchema(pesertaTable).omit({
  id: true,
  nomorPeserta: true,
  qrCode: true,
  createdAt: true,
});

export type InsertPeserta = z.infer<typeof insertPesertaSchema>;
export type Peserta = typeof pesertaTable.$inferSelect;

import { Router, type IRouter } from "express";
import { db, pesertaTable, kuponTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import {
  CreatePesertaBody,
  UpdatePesertaBody,
  GetPesertaParams,
  UpdatePesertaParams,
  DeletePesertaParams,
  ExportPesertaQueryParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

function generateNomorPeserta(id: number): string {
  return `ITK-${String(id).padStart(4, "0")}`;
}

function generateQrCode(id: number, nama: string): string {
  const ts = Date.now();
  return `QR-${id}-${ts}`;
}

router.get("/export", async (req, res) => {
  try {
    const query = ExportPesertaQueryParams.parse(req.query);
    const tanggal = query.tanggal ?? new Date().toISOString().split("T")[0];

    const pesertaList = await db.select().from(pesertaTable).orderBy(pesertaTable.id);

    const kuponList = await db
      .select()
      .from(kuponTable)
      .where(eq(kuponTable.tanggal, tanggal));

    const kuponMap = new Map<string, { makan_malam?: string; sahur?: string }>();
    for (const k of kuponList) {
      const key = k.pesertaId.toString();
      if (!kuponMap.has(key)) kuponMap.set(key, {});
      const entry = kuponMap.get(key)!;
      if (k.jenisKupon === "makan_malam") entry.makan_malam = k.statusKupon;
      if (k.jenisKupon === "sahur") entry.sahur = k.statusKupon;
    }

    const data = pesertaList.map((p) => {
      const kMap = kuponMap.get(p.id.toString()) ?? {};
      return {
        "No. Peserta": p.nomorPeserta,
        Nama: p.nama,
        "No. HP": p.nomorHp,
        Alamat: p.alamat,
        "NFC UID": p.nfcUid ?? "-",
        "QR Code": p.qrCode,
        Catatan: p.catatan ?? "-",
        [`Makan Malam (${tanggal})`]: kMap.makan_malam === "sudah_diambil" ? "Sudah Diambil" : "Belum Diambil",
        [`Sahur (${tanggal})`]: kMap.sahur === "sudah_diambil" ? "Sudah Diambil" : "Belum Diambil",
        "Tanggal Daftar": p.createdAt.toISOString().split("T")[0],
      };
    });

    res.json({ data });
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
});

router.get("/", async (_req, res) => {
  try {
    const peserta = await db.select().from(pesertaTable).orderBy(pesertaTable.id);
    const result = peserta.map((p) => ({
      id: p.id,
      nama: p.nama,
      nomorPeserta: p.nomorPeserta,
      nomorHp: p.nomorHp,
      alamat: p.alamat,
      nfcUid: p.nfcUid,
      qrCode: p.qrCode,
      catatan: p.catatan,
      createdAt: p.createdAt.toISOString(),
    }));
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
});

router.post("/", async (req, res) => {
  try {
    const body = CreatePesertaBody.parse(req.body);

    const [newPeserta] = await db
      .insert(pesertaTable)
      .values({
        nama: body.nama,
        nomorPeserta: "TEMP",
        nomorHp: body.nomorHp,
        alamat: body.alamat,
        catatan: body.catatan ?? null,
        qrCode: "TEMP",
      })
      .returning();

    const nomorPeserta = generateNomorPeserta(newPeserta.id);
    const qrCode = generateQrCode(newPeserta.id, body.nama);

    const [updated] = await db
      .update(pesertaTable)
      .set({ nomorPeserta, qrCode })
      .where(eq(pesertaTable.id, newPeserta.id))
      .returning();

    res.status(201).json({
      id: updated.id,
      nama: updated.nama,
      nomorPeserta: updated.nomorPeserta,
      nomorHp: updated.nomorHp,
      alamat: updated.alamat,
      nfcUid: updated.nfcUid,
      qrCode: updated.qrCode,
      catatan: updated.catatan,
      createdAt: updated.createdAt.toISOString(),
    });
  } catch (err: any) {
    if (err?.name === "ZodError") {
      res.status(400).json({ error: err.message });
    } else {
      res.status(500).json({ error: "Server error" });
    }
  }
});

router.get("/:id", async (req, res) => {
  try {
    const { id } = GetPesertaParams.parse({ id: Number(req.params.id) });
    const [peserta] = await db.select().from(pesertaTable).where(eq(pesertaTable.id, id));
    if (!peserta) {
      res.status(404).json({ error: "Peserta tidak ditemukan" });
      return;
    }
    res.json({
      id: peserta.id,
      nama: peserta.nama,
      nomorPeserta: peserta.nomorPeserta,
      nomorHp: peserta.nomorHp,
      alamat: peserta.alamat,
      nfcUid: peserta.nfcUid,
      qrCode: peserta.qrCode,
      catatan: peserta.catatan,
      createdAt: peserta.createdAt.toISOString(),
    });
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
});

router.put("/:id", async (req, res) => {
  try {
    const { id } = UpdatePesertaParams.parse({ id: Number(req.params.id) });
    const body = UpdatePesertaBody.parse(req.body);

    const updateData: Record<string, string | null | undefined> = {};
    if (body.nama !== undefined) updateData.nama = body.nama;
    if (body.nomorHp !== undefined) updateData.nomorHp = body.nomorHp;
    if (body.alamat !== undefined) updateData.alamat = body.alamat;
    if (body.catatan !== undefined) updateData.catatan = body.catatan;

    const [updated] = await db
      .update(pesertaTable)
      .set(updateData)
      .where(eq(pesertaTable.id, id))
      .returning();

    if (!updated) {
      res.status(404).json({ error: "Peserta tidak ditemukan" });
      return;
    }

    res.json({
      id: updated.id,
      nama: updated.nama,
      nomorPeserta: updated.nomorPeserta,
      nomorHp: updated.nomorHp,
      alamat: updated.alamat,
      nfcUid: updated.nfcUid,
      qrCode: updated.qrCode,
      catatan: updated.catatan,
      createdAt: updated.createdAt.toISOString(),
    });
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const { id } = DeletePesertaParams.parse({ id: Number(req.params.id) });
    await db.delete(pesertaTable).where(eq(pesertaTable.id, id));
    res.json({ success: true, message: "Peserta berhasil dihapus" });
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
});

export default router;

import { Router, type IRouter } from "express";
import { db, pesertaTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { PairNfcBody } from "@workspace/api-zod";

const router: IRouter = Router();

router.post("/pair", async (req, res) => {
  try {
    const body = PairNfcBody.parse(req.body);
    const { pesertaId, nfcUid } = body;

    const [peserta] = await db
      .select()
      .from(pesertaTable)
      .where(eq(pesertaTable.id, pesertaId));

    if (!peserta) {
      res.status(404).json({ error: "Peserta tidak ditemukan" });
      return;
    }

    const [updated] = await db
      .update(pesertaTable)
      .set({ nfcUid })
      .where(eq(pesertaTable.id, pesertaId))
      .returning();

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
  } catch (err: any) {
    if (err?.name === "ZodError") {
      res.status(400).json({ error: err.message });
    } else {
      res.status(500).json({ error: "Server error" });
    }
  }
});

export default router;

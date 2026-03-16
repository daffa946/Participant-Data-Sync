import { Router, type IRouter } from "express";
import { db, pesertaTable, kuponTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import {
  ScanKuponBody,
  ResetKuponBody,
  ListKuponQueryParams,
  GetKuponSummaryQueryParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/summary", async (req, res) => {
  try {
    const query = GetKuponSummaryQueryParams.parse(req.query);
    const tanggal = query.tanggal ?? new Date().toISOString().split("T")[0];

    const totalPeserta = await db.select().from(pesertaTable);

    const kuponList = await db
      .select()
      .from(kuponTable)
      .where(eq(kuponTable.tanggal, tanggal));

    let makanMalamSudahDiambil = 0;
    let sahurSudahDiambil = 0;

    for (const k of kuponList) {
      if (k.jenisKupon === "makan_malam" && k.statusKupon === "sudah_diambil") makanMalamSudahDiambil++;
      if (k.jenisKupon === "sahur" && k.statusKupon === "sudah_diambil") sahurSudahDiambil++;
    }

    const total = totalPeserta.length;

    res.json({
      tanggal,
      totalPeserta: total,
      makanMalamSudahDiambil,
      makanMalamBelumDiambil: total - makanMalamSudahDiambil,
      sahurSudahDiambil,
      sahurBelumDiambil: total - sahurSudahDiambil,
    });
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
});

router.get("/", async (req, res) => {
  try {
    const query = ListKuponQueryParams.parse(req.query);
    const tanggal = query.tanggal ?? new Date().toISOString().split("T")[0];

    const pesertaList = await db.select().from(pesertaTable).orderBy(pesertaTable.id);

    const kuponList = await db
      .select()
      .from(kuponTable)
      .where(eq(kuponTable.tanggal, tanggal));

    const kuponMap = new Map<string, Map<string, typeof kuponList[0]>>();
    for (const k of kuponList) {
      const pid = k.pesertaId.toString();
      if (!kuponMap.has(pid)) kuponMap.set(pid, new Map());
      kuponMap.get(pid)!.set(k.jenisKupon, k);
    }

    const result = [];
    for (const p of pesertaList) {
      const pMap = kuponMap.get(p.id.toString()) ?? new Map();
      for (const jenis of ["makan_malam", "sahur"] as const) {
        const existing = pMap.get(jenis);
        result.push({
          id: existing?.id ?? 0,
          pesertaId: p.id,
          pesertaNama: p.nama,
          pesertaNomorPeserta: p.nomorPeserta,
          tanggal,
          jenisKupon: jenis,
          statusKupon: existing?.statusKupon ?? "belum_diambil",
          waktuPengambilan: existing?.waktuPengambilan?.toISOString() ?? null,
        });
      }
    }

    res.json(result);
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
});

router.post("/scan", async (req, res) => {
  try {
    const body = ScanKuponBody.parse(req.body);
    const { identifier, jenisKupon, tanggal } = body;

    const allPeserta = await db.select().from(pesertaTable);
    const idLower = identifier.toLowerCase().trim();

    let peserta = allPeserta.find(
      (p) =>
        p.qrCode === identifier ||
        p.nfcUid === identifier ||
        p.nomorPeserta === identifier
    );

    if (!peserta) {
      const byName = allPeserta.filter(
        (p) => p.nama.toLowerCase() === idLower
      );
      if (byName.length === 1) {
        peserta = byName[0];
      } else if (byName.length > 1) {
        res.status(400).json({ error: `Ditemukan ${byName.length} peserta dengan nama "${identifier}". Gunakan QR Code atau No. Peserta agar lebih spesifik.` });
        return;
      }
    }

    if (!peserta) {
      const byNamePartial = allPeserta.filter(
        (p) => p.nama.toLowerCase().includes(idLower)
      );
      if (byNamePartial.length === 1) {
        peserta = byNamePartial[0];
      } else if (byNamePartial.length > 1) {
        const namaList = byNamePartial.slice(0, 5).map((p) => p.nama).join(", ");
        res.status(400).json({ error: `Nama "${identifier}" cocok dengan beberapa peserta: ${namaList}. Ketik nama lengkap atau gunakan No. Peserta.` });
        return;
      }
    }

    if (!peserta) {
      res.status(400).json({ error: "Peserta tidak ditemukan. Coba dengan nama lengkap, No. Peserta, atau scan QR Code." });
      return;
    }

    const [existingKupon] = await db
      .select()
      .from(kuponTable)
      .where(
        and(
          eq(kuponTable.pesertaId, peserta.id),
          eq(kuponTable.tanggal, tanggal),
          eq(kuponTable.jenisKupon, jenisKupon)
        )
      );

    if (existingKupon && existingKupon.statusKupon === "sudah_diambil") {
      res.status(400).json({
        error: `${peserta.nama} sudah mengambil ${jenisKupon === "makan_malam" ? "Makan Malam" : "Sahur"} hari ini.`,
      });
      return;
    }

    let kupon: typeof kuponTable.$inferSelect;

    if (existingKupon) {
      const [updated] = await db
        .update(kuponTable)
        .set({ statusKupon: "sudah_diambil", waktuPengambilan: new Date() })
        .where(eq(kuponTable.id, existingKupon.id))
        .returning();
      kupon = updated;
    } else {
      const [created] = await db
        .insert(kuponTable)
        .values({
          pesertaId: peserta.id,
          tanggal,
          jenisKupon,
          statusKupon: "sudah_diambil",
          waktuPengambilan: new Date(),
        })
        .returning();
      kupon = created;
    }

    res.json({
      success: true,
      message: `Berhasil! ${peserta.nama} mengambil ${jenisKupon === "makan_malam" ? "Makan Malam" : "Sahur"}`,
      peserta: {
        id: peserta.id,
        nama: peserta.nama,
        nomorPeserta: peserta.nomorPeserta,
        nomorHp: peserta.nomorHp,
        alamat: peserta.alamat,
        nfcUid: peserta.nfcUid,
        qrCode: peserta.qrCode,
        catatan: peserta.catatan,
        createdAt: peserta.createdAt.toISOString(),
      },
      kupon: {
        id: kupon.id,
        pesertaId: kupon.pesertaId,
        pesertaNama: peserta.nama,
        pesertaNomorPeserta: peserta.nomorPeserta,
        tanggal: kupon.tanggal,
        jenisKupon: kupon.jenisKupon,
        statusKupon: kupon.statusKupon,
        waktuPengambilan: kupon.waktuPengambilan?.toISOString() ?? null,
      },
    });
  } catch (err: any) {
    if (err?.name === "ZodError") {
      res.status(400).json({ error: err.message });
    } else {
      res.status(500).json({ error: "Server error" });
    }
  }
});

router.post("/reset", async (req, res) => {
  try {
    const body = ResetKuponBody.parse(req.body);
    const { tanggal, jenisKupon } = body;

    if (jenisKupon === "semua") {
      await db
        .update(kuponTable)
        .set({ statusKupon: "belum_diambil", waktuPengambilan: null })
        .where(eq(kuponTable.tanggal, tanggal));
    } else {
      await db
        .update(kuponTable)
        .set({ statusKupon: "belum_diambil", waktuPengambilan: null })
        .where(
          and(
            eq(kuponTable.tanggal, tanggal),
            eq(kuponTable.jenisKupon, jenisKupon)
          )
        );
    }

    res.json({ success: true, message: "Kupon berhasil direset" });
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
});

export default router;

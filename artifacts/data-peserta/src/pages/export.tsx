import React, { useState } from "react";
import { exportPeserta } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, Button } from "@/components/ui-elements";
import { Download, FileSpreadsheet, ChevronLeft, ChevronRight } from "lucide-react";
import * as XLSX from "xlsx";
import { getCurrentDateString, formatHijriDate, addDaysToHijriString } from "@/lib/utils";

export default function ExportData() {
  const [tanggal, setTanggal] = useState(getCurrentDateString());
  const [isFetching, setIsFetching] = useState(false);

  const prevDay = () => setTanggal(prev => addDaysToHijriString(prev, -1));
  const nextDay = () => setTanggal(prev => addDaysToHijriString(prev, 1));
  const goToday = () => setTanggal(getCurrentDateString());
  const isToday = tanggal === getCurrentDateString();

  const handleExport = async () => {
    setIsFetching(true);
    try {
      const result = await exportPeserta({ tanggal });
      if (result && result.data.length > 0) {
        const ws = XLSX.utils.json_to_sheet(result.data);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, "Data_Peserta");
        const fileName = `Data_Itikaf_${formatHijriDate(tanggal).replace(/ /g, "_")}.xlsx`;
        XLSX.writeFile(wb, fileName);
      } else {
        alert("Tidak ada data untuk diexport pada tanggal tersebut.");
      }
    } catch {
      alert("Gagal mengunduh data. Silakan coba lagi.");
    } finally {
      setIsFetching(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-foreground mb-2">Export Data</h1>
        <p className="text-muted-foreground">Unduh laporan kehadiran dan status kupon dalam format Excel.</p>
      </div>

      <Card className="border shadow-lg overflow-hidden">
        <CardHeader className="pb-4">
          <CardTitle className="text-primary flex items-center gap-2">
            <Download size={20} /> Laporan Harian
          </CardTitle>
        </CardHeader>
        <CardContent className="p-8 space-y-6">
          {/* Hijri Date Navigator */}
          <div>
            <label className="text-sm font-semibold text-foreground block mb-3">Pilih Tanggal Hijriyah</label>
            <div className="flex items-center gap-2 bg-background border border-border rounded-xl p-1 w-fit">
              <button
                onClick={prevDay}
                className="w-9 h-9 flex items-center justify-center rounded-lg hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors"
              >
                <ChevronLeft size={18} />
              </button>
              <div className="px-4 py-1.5 text-center min-w-[200px]">
                <div className="font-semibold text-foreground">{formatHijriDate(tanggal)}</div>
                {!isToday ? (
                  <button onClick={goToday} className="text-xs text-primary hover:underline mt-0.5">
                    Kembali ke Hari Ini
                  </button>
                ) : (
                  <div className="text-xs text-success mt-0.5">● Hari Ini</div>
                )}
              </div>
              <button
                onClick={nextDay}
                className="w-9 h-9 flex items-center justify-center rounded-lg hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors"
              >
                <ChevronRight size={18} />
              </button>
            </div>
            <p className="text-xs text-muted-foreground mt-2">Data kupon akan disesuaikan dengan tanggal Hijriyah yang dipilih.</p>
          </div>

          <Button
            size="lg"
            onClick={handleExport}
            disabled={isFetching}
            className="w-full"
          >
            <FileSpreadsheet className="w-5 h-5 mr-2" />
            {isFetching ? "Mengunduh..." : "Download Excel (.xlsx)"}
          </Button>
        </CardContent>
      </Card>

      <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-xl border border-blue-100 dark:border-blue-800/30 text-sm text-blue-800 dark:text-blue-300">
        <strong>Kolom yang tersedia:</strong> No. Peserta, Nama, No. HP, Alamat, NFC UID, QR Code, Catatan,
        Status Makan Malam, Status Sahur, dan Tanggal Daftar.
      </div>
    </div>
  );
}

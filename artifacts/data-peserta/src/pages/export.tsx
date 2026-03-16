import React, { useState } from "react";
import { exportPeserta } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, Button, Input } from "@/components/ui-elements";
import { Download, FileSpreadsheet, CalendarDays } from "lucide-react";
import * as XLSX from "xlsx";
import { getCurrentDateString } from "@/lib/utils";

export default function ExportData() {
  const [tanggal, setTanggal] = useState(getCurrentDateString());
  const [isFetching, setIsFetching] = useState(false);

  const handleExport = async () => {
    setIsFetching(true);
    try {
      const result = await exportPeserta({ tanggal });
      if (result && result.data.length > 0) {
        const ws = XLSX.utils.json_to_sheet(result.data);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, "Data_Peserta");
        const fileName = `Data_Itikaf_${tanggal}.xlsx`;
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

      <Card className="border shadow-lg overflow-hidden relative">
        <CardHeader className="pb-4">
          <CardTitle className="text-primary flex items-center gap-2">
            <Download size={20} /> Laporan Harian
          </CardTitle>
        </CardHeader>
        <CardContent className="p-8 relative z-10">
          <div className="flex flex-col md:flex-row gap-6 items-end">
            <div className="flex-1 w-full space-y-2">
              <label className="text-sm font-semibold text-foreground flex items-center gap-2">
                <CalendarDays size={16} className="text-primary" /> Tanggal Laporan
              </label>
              <Input
                type="date"
                value={tanggal}
                onChange={(e) => setTanggal(e.target.value)}
                className="bg-background w-full"
              />
              <p className="text-xs text-muted-foreground mt-1">Data kupon akan disesuaikan dengan tanggal yang dipilih.</p>
            </div>
            <Button
              size="lg"
              onClick={handleExport}
              disabled={isFetching}
              className="w-full md:w-auto px-8"
            >
              <FileSpreadsheet className="w-5 h-5 mr-2" />
              {isFetching ? "Mengunduh..." : "Download Excel"}
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-xl border border-blue-100 dark:border-blue-800/30 text-sm text-blue-800 dark:text-blue-300">
        <strong>Informasi Kolom Excel:</strong> File yang diunduh akan berisi No. Peserta, Nama, No. HP, Alamat,
        Status NFC, Status Kupon Makan Malam, Status Kupon Sahur, dan Waktu Pengambilan.
      </div>
    </div>
  );
}

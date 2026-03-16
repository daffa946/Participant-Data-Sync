import React, { useState } from "react";
import { useScanKupon, useListKupon, useResetKupon } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, Button, Input, Badge } from "@/components/ui-elements";
import { QRScanner } from "@/components/qr-scanner";
import { Utensils, Coffee, Search, CheckCircle2, XCircle, RotateCcw, AlertTriangle, ChevronLeft, ChevronRight } from "lucide-react";
import { getCurrentDateString, formatHijriDate, addDaysToHijriString, formatWitaTime, cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";

function getJenisKuponOtomatis(): "sahur" | "makan_malam" {
  const now = new Date();
  const witaHour = (now.getUTCHours() + 8) % 24;
  if (witaHour >= 3 && witaHour < 5) return "sahur";
  if (witaHour >= 8 && witaHour < 10) return "makan_malam";
  return "makan_malam";
}

function getInfoWaktu(): { label: string; aktif: boolean } {
  const now = new Date();
  const witaHour = (now.getUTCHours() + 8) % 24;
  if (witaHour >= 3 && witaHour < 5) return { label: "Waktu Sahur (03:00–05:00)", aktif: true };
  if (witaHour >= 8 && witaHour < 10) return { label: "Waktu Makan Malam (08:00–10:00)", aktif: true };
  return { label: "Di luar jam makan", aktif: false };
}

export default function Kupon() {
  const [tanggal, setTanggal] = useState(getCurrentDateString());
  const [jenisKupon, setJenisKupon] = useState<"makan_malam" | "sahur">(getJenisKuponOtomatis);
  const infoWaktu = getInfoWaktu();
  const [manualId, setManualId] = useState("");
  const [isScanning, setIsScanning] = useState(false);
  const [scanResult, setScanResult] = useState<{ success: boolean; message: string; peserta?: any; type?: string } | null>(null);

  const { data: kuponList = [], refetch: refetchKupon, isLoading: isLoadingKupon } = useListKupon({ tanggal });
  const scanMutation = useScanKupon();
  const resetMutation = useResetKupon();

  const handleScan = async (identifier: string) => {
    if (!identifier || scanMutation.isPending) return;
    try {
      const res = await scanMutation.mutateAsync({
        data: { identifier, jenisKupon, tanggal }
      });
      setScanResult({ success: true, message: res.message, peserta: res.peserta, type: jenisKupon });
      refetchKupon();
      if (manualId) setManualId("");
    } catch (err: any) {
      setScanResult({
        success: false,
        message: err?.response?.data?.error || "Gagal memproses kupon",
        type: jenisKupon
      });
    }
    setTimeout(() => setScanResult(null), 6000);
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleScan(manualId);
  };

  const handleReset = async () => {
    if (window.confirm(`Yakin ingin mereset kupon ${jenisKupon === 'makan_malam' ? 'Makan Malam' : 'Sahur'} untuk ${formatHijriDate(tanggal)}?`)) {
      await resetMutation.mutateAsync({ data: { tanggal, jenisKupon } });
      refetchKupon();
    }
  };

  const prevDay = () => setTanggal(prev => addDaysToHijriString(prev, -1));
  const nextDay = () => setTanggal(prev => addDaysToHijriString(prev, 1));
  const goToday = () => setTanggal(getCurrentDateString());

  const today = getCurrentDateString();
  const isToday = tanggal === today;

  const filteredKupon = kuponList.filter(k => k.jenisKupon === jenisKupon && k.statusKupon === "sudah_diambil");
  const totalAll = kuponList.filter(k => k.jenisKupon === jenisKupon).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl md:text-4xl font-display font-bold text-foreground mb-1">Scan Kupon</h1>
          <p className="text-muted-foreground text-sm">Verifikasi pengambilan konsumsi peserta itikaf.</p>
        </div>

        {/* Hijri Date Navigator */}
        <div className="flex items-center gap-2 bg-card border border-border rounded-xl shadow-sm p-1">
          <button
            onClick={prevDay}
            className="w-9 h-9 flex items-center justify-center rounded-lg hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors"
            title="Hari sebelumnya"
          >
            <ChevronLeft size={18} />
          </button>
          <div className="px-3 py-1 text-center min-w-[170px]">
            <div className="font-semibold text-foreground text-sm">{formatHijriDate(tanggal)}</div>
            {!isToday && (
              <button onClick={goToday} className="text-xs text-primary hover:underline mt-0.5">
                Kembali ke Hari Ini
              </button>
            )}
            {isToday && <div className="text-xs text-success mt-0.5">● Hari Ini</div>}
          </div>
          <button
            onClick={nextDay}
            className="w-9 h-9 flex items-center justify-center rounded-lg hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors"
            title="Hari berikutnya"
          >
            <ChevronRight size={18} />
          </button>
        </div>
      </div>

      {/* Info Waktu Otomatis */}
      <div className={cn(
        "flex items-center justify-center gap-2 text-xs py-1.5 px-3 rounded-full mx-auto w-fit border",
        infoWaktu.aktif
          ? "bg-success/10 text-success border-success/20"
          : "bg-secondary text-muted-foreground border-border"
      )}>
        <span className={infoWaktu.aktif ? "text-success" : "text-muted-foreground"}>●</span>
        {infoWaktu.aktif ? `Otomatis: ${infoWaktu.label}` : infoWaktu.label} · bisa ganti manual
      </div>

      {/* Jenis Kupon Toggle */}
      <div className="flex p-1 bg-secondary/50 rounded-xl max-w-md mx-auto relative overflow-hidden shadow-inner">
        <div
          className="absolute inset-y-1 w-[calc(50%-4px)] bg-card rounded-lg shadow-sm transition-transform duration-300 ease-in-out"
          style={{ transform: jenisKupon === 'makan_malam' ? 'translateX(4px)' : 'translateX(calc(100% + 4px))' }}
        />
        <button
          onClick={() => setJenisKupon("makan_malam")}
          className={cn(
            "flex-1 flex items-center justify-center py-3 text-sm font-semibold rounded-lg z-10 transition-colors",
            jenisKupon === "makan_malam" ? "text-primary" : "text-muted-foreground hover:text-foreground"
          )}
        >
          <Utensils className="w-4 h-4 mr-2" /> Makan Malam
        </button>
        <button
          onClick={() => setJenisKupon("sahur")}
          className={cn(
            "flex-1 flex items-center justify-center py-3 text-sm font-semibold rounded-lg z-10 transition-colors",
            jenisKupon === "sahur" ? "text-accent-foreground" : "text-muted-foreground hover:text-foreground"
          )}
        >
          <Coffee className="w-4 h-4 mr-2" /> Sahur
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Scanner Section */}
        <div className="lg:col-span-5 space-y-6">
          <Card className="overflow-hidden border-2 border-primary/20 shadow-xl shadow-primary/5">
            <CardHeader className="bg-primary/5 pb-4">
              <CardTitle className="text-center text-primary flex items-center justify-center gap-2">
                <Search size={20} /> Arahkan QR Code
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6 pt-0">
              <div className="mb-6 mt-2">
                <QRScanner onScan={handleScan} isActive={isScanning} />
              </div>
              <div className="flex justify-center mb-6">
                <Button
                  onClick={() => setIsScanning(!isScanning)}
                  variant={isScanning ? "destructive" : "default"}
                  className="w-full max-w-[200px] rounded-full"
                >
                  {isScanning ? "Hentikan Kamera" : "Mulai Kamera"}
                </Button>
              </div>
              <div className="relative">
                <div className="absolute inset-0 flex items-center"><span className="w-full border-t border-border" /></div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-card px-2 text-muted-foreground">Atau Input Manual</span>
                </div>
              </div>
              <form onSubmit={handleManualSubmit} className="mt-4 flex gap-2">
                <Input
                  placeholder="Nama, No. Peserta, QR Code, atau NFC UID"
                  value={manualId}
                  onChange={(e) => setManualId(e.target.value)}
                  className="bg-secondary/50"
                  disabled={scanMutation.isPending}
                />
                <Button type="submit" disabled={!manualId || scanMutation.isPending} isLoading={scanMutation.isPending}>
                  Cek
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Result Alert */}
          <AnimatePresence>
            {scanResult && (
              <motion.div
                initial={{ opacity: 0, y: 20, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className={cn(
                  "p-6 rounded-2xl shadow-xl flex items-start gap-4 border-2",
                  scanResult.success
                    ? "bg-success/10 border-success/30"
                    : "bg-destructive/10 border-destructive/30"
                )}
              >
                <div className={cn(
                  "p-3 rounded-full flex-shrink-0 mt-1",
                  scanResult.success ? "bg-success text-white" : "bg-destructive text-white"
                )}>
                  {scanResult.success ? <CheckCircle2 size={32} /> : <XCircle size={32} />}
                </div>
                <div>
                  <h3 className={cn(
                    "text-xl font-display font-bold mb-1",
                    scanResult.success ? "text-success" : "text-destructive"
                  )}>
                    {scanResult.success ? "Berhasil!" : "Ditolak!"}
                  </h3>
                  <p className="text-foreground/80 font-medium mb-3">{scanResult.message}</p>
                  {scanResult.peserta && (
                    <div className="bg-card p-3 rounded-xl border border-border text-sm text-foreground">
                      <div className="grid grid-cols-2 gap-y-1">
                        <span className="text-muted-foreground">Nama</span>
                        <span className="font-semibold text-right">{scanResult.peserta.nama}</span>
                        <span className="text-muted-foreground">No. Peserta</span>
                        <span className="font-semibold text-right">{scanResult.peserta.nomorPeserta}</span>
                        <span className="text-muted-foreground">Kupon</span>
                        <span className="font-semibold text-right capitalize">{scanResult.type?.replace('_', ' ')}</span>
                        <span className="text-muted-foreground">Tanggal</span>
                        <span className="font-semibold text-right">{formatHijriDate(tanggal)}</span>
                      </div>
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* History Table */}
        <div className="lg:col-span-7">
          <Card className="h-full border-0 shadow-lg flex flex-col">
            <CardHeader className="border-b border-border/50 flex flex-row items-center justify-between bg-secondary/20">
              <div>
                <CardTitle>Riwayat {jenisKupon === 'makan_malam' ? 'Makan Malam' : 'Sahur'}</CardTitle>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {filteredKupon.length} / {totalAll} peserta · {formatHijriDate(tanggal)}
                </p>
              </div>
              <Button
                onClick={handleReset}
                variant="outline"
                size="sm"
                className="text-destructive border-destructive hover:bg-destructive hover:text-white"
                disabled={resetMutation.isPending}
              >
                <RotateCcw className="w-4 h-4 mr-2" /> Reset
              </Button>
            </CardHeader>
            <div className="overflow-y-auto flex-1 p-0 max-h-[500px]">
              <table className="w-full text-sm text-left">
                <thead className="text-xs text-muted-foreground uppercase sticky top-0 bg-card border-b border-border shadow-sm">
                  <tr>
                    <th className="px-6 py-4 font-semibold">Peserta</th>
                    <th className="px-6 py-4 font-semibold">Waktu WITA</th>
                    <th className="px-6 py-4 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/50">
                  {isLoadingKupon ? (
                    <tr><td colSpan={3} className="p-8 text-center text-muted-foreground">Memuat data...</td></tr>
                  ) : filteredKupon.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="p-12 text-center text-muted-foreground">
                        <AlertTriangle className="w-12 h-12 mb-3 text-muted-foreground/30 mx-auto" />
                        Belum ada yang mengambil kupon
                      </td>
                    </tr>
                  ) : (
                    filteredKupon
                      .sort((a, b) => new Date(b.waktuPengambilan || "").getTime() - new Date(a.waktuPengambilan || "").getTime())
                      .map((kupon) => (
                        <tr key={kupon.id} className="hover:bg-secondary/30 transition-colors">
                          <td className="px-6 py-4">
                            <p className="font-semibold text-foreground">{kupon.pesertaNama}</p>
                            <p className="text-xs text-muted-foreground">{kupon.pesertaNomorPeserta}</p>
                          </td>
                          <td className="px-6 py-4 text-muted-foreground font-mono text-xs tabular-nums">
                            {formatWitaTime(kupon.waktuPengambilan)}
                          </td>
                          <td className="px-6 py-4">
                            <Badge variant="success" className="bg-success/15">Selesai</Badge>
                          </td>
                        </tr>
                      ))
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

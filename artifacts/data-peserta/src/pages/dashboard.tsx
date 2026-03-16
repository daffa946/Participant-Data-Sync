import React, { useState } from "react";
import { useListPeserta, useGetKuponSummary, useUpdatePeserta, useDeletePeserta } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, Badge, Button, Input, Label } from "@/components/ui-elements";
import { Search, UserCheck, Utensils, Coffee, AlertCircle, Pencil, Trash2, X, Save, QrCode } from "lucide-react";
import { getCurrentDateString, formatHijriDate } from "@/lib/utils";
import { useQueryClient } from "@tanstack/react-query";
import { QRCodeSVG } from "qrcode.react";

type Peserta = {
  id: number;
  nama: string;
  nomorPeserta: string;
  nomorHp: string;
  alamat: string;
  nfcUid?: string | null;
  qrCode: string;
  catatan?: string | null;
  createdAt: string;
};

function EditModal({ peserta, onClose }: { peserta: Peserta; onClose: () => void }) {
  const [form, setForm] = useState({
    nama: peserta.nama,
    nomorHp: peserta.nomorHp,
    alamat: peserta.alamat,
    catatan: peserta.catatan ?? "",
  });
  const [error, setError] = useState("");
  const queryClient = useQueryClient();
  const updateMutation = useUpdatePeserta();

  const handleSave = async () => {
    if (!form.nama.trim() || !form.nomorHp.trim() || !form.alamat.trim()) {
      setError("Nama, No. HP, dan Alamat wajib diisi.");
      return;
    }
    try {
      await updateMutation.mutateAsync({
        id: peserta.id,
        data: {
          nama: form.nama.trim(),
          nomorHp: form.nomorHp.trim(),
          alamat: form.alamat.trim(),
          catatan: form.catatan.trim() || null,
        },
      });
      await queryClient.invalidateQueries({ queryKey: ["listPeserta"] });
      onClose();
    } catch {
      setError("Gagal menyimpan. Coba lagi.");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-card rounded-2xl shadow-2xl w-full max-w-md border border-border">
        <div className="flex items-center justify-between p-6 border-b border-border">
          <div>
            <h2 className="text-lg font-bold text-foreground">Edit Peserta</h2>
            <p className="text-xs text-muted-foreground mt-0.5">{peserta.nomorPeserta}</p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="edit-nama">Nama <span className="text-destructive">*</span></Label>
            <Input
              id="edit-nama"
              value={form.nama}
              onChange={(e) => setForm(f => ({ ...f, nama: e.target.value }))}
              placeholder="Nama lengkap"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="edit-hp">No. HP <span className="text-destructive">*</span></Label>
            <Input
              id="edit-hp"
              value={form.nomorHp}
              onChange={(e) => setForm(f => ({ ...f, nomorHp: e.target.value }))}
              placeholder="08xx-xxxx-xxxx"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="edit-alamat">Alamat <span className="text-destructive">*</span></Label>
            <Input
              id="edit-alamat"
              value={form.alamat}
              onChange={(e) => setForm(f => ({ ...f, alamat: e.target.value }))}
              placeholder="Alamat lengkap"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="edit-catatan">Catatan</Label>
            <Input
              id="edit-catatan"
              value={form.catatan}
              onChange={(e) => setForm(f => ({ ...f, catatan: e.target.value }))}
              placeholder="Opsional"
            />
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
        </div>

        <div className="flex gap-3 p-6 pt-0">
          <Button variant="outline" className="flex-1" onClick={onClose} disabled={updateMutation.isPending}>
            Batal
          </Button>
          <Button className="flex-1" onClick={handleSave} disabled={updateMutation.isPending}>
            <Save size={16} className="mr-2" />
            {updateMutation.isPending ? "Menyimpan..." : "Simpan"}
          </Button>
        </div>
      </div>
    </div>
  );
}

function QRModal({ peserta, onClose }: { peserta: Peserta; onClose: () => void }) {
  const wrapperRef = React.useRef<HTMLDivElement>(null);

  const handleDownload = () => {
    const svgEl = wrapperRef.current?.querySelector("svg");
    if (!svgEl) return;
    const qrSize = 560;
    const padding = 40;
    const nameHeight = 100;
    const totalHeight = padding + qrSize + nameHeight + padding;
    const totalWidth = qrSize + padding * 2;
    const canvas = document.createElement("canvas");
    canvas.width = totalWidth;
    canvas.height = totalHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const serializer = new XMLSerializer();
    const svgStr = serializer.serializeToString(svgEl);
    const blob = new Blob([svgStr], { type: "image/svg+xml" });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, totalWidth, totalHeight);
      ctx.drawImage(img, padding, padding, qrSize, qrSize);
      ctx.fillStyle = "#1a1a1a";
      ctx.font = `bold 36px sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText(peserta.nama, totalWidth / 2, padding + qrSize + 52);
      ctx.fillStyle = "#666666";
      ctx.font = `28px sans-serif`;
      ctx.fillText(peserta.nomorPeserta, totalWidth / 2, padding + qrSize + 92);
      const a = document.createElement("a");
      a.download = `QR-${peserta.nomorPeserta}.png`;
      a.href = canvas.toDataURL("image/png");
      a.click();
      URL.revokeObjectURL(url);
    };
    img.src = url;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-card rounded-2xl shadow-2xl w-full max-w-xs border border-border" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between p-5 border-b border-border">
          <div>
            <h2 className="text-base font-bold text-foreground">QR Code Peserta</h2>
            <p className="text-xs text-muted-foreground mt-0.5">{peserta.nomorPeserta} · {peserta.nama}</p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors"
          >
            <X size={18} />
          </button>
        </div>
        <div className="flex flex-col items-center gap-4 p-6">
          <div ref={wrapperRef} className="bg-white p-4 rounded-xl shadow-inner border border-border flex flex-col items-center gap-2">
            <QRCodeSVG
              value={peserta.qrCode}
              size={200}
              level="H"
              includeMargin={false}
            />
            <p className="text-sm font-bold text-gray-800 text-center leading-tight">{peserta.nama}</p>
            <p className="text-xs text-gray-500 text-center">{peserta.nomorPeserta}</p>
          </div>
          <p className="text-xs font-mono text-muted-foreground break-all text-center">{peserta.qrCode}</p>
          <Button variant="outline" className="w-full" onClick={handleDownload}>
            Unduh QR Code (PNG)
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const [search, setSearch] = useState("");
  const [editingPeserta, setEditingPeserta] = useState<Peserta | null>(null);
  const [qrPeserta, setQrPeserta] = useState<Peserta | null>(null);
  const today = getCurrentDateString();

  const queryClient = useQueryClient();
  const { data: pesertaList = [], isLoading: isLoadingPeserta } = useListPeserta();
  const { data: summary, isLoading: isLoadingSummary } = useGetKuponSummary({ tanggal: today });
  const deleteMutation = useDeletePeserta();

  const filteredPeserta = pesertaList.filter(p =>
    p.nama.toLowerCase().includes(search.toLowerCase()) ||
    p.nomorPeserta.includes(search) ||
    p.qrCode.includes(search)
  );

  const handleDelete = async (peserta: Peserta) => {
    if (!window.confirm(`Hapus peserta "${peserta.nama}" (${peserta.nomorPeserta})?\n\nData kupon peserta ini juga akan ikut terhapus.`)) return;
    try {
      await deleteMutation.mutateAsync({ id: peserta.id });
      await queryClient.invalidateQueries({ queryKey: ["listPeserta"] });
      await queryClient.invalidateQueries({ queryKey: ["getKuponSummary"] });
    } catch {
      alert("Gagal menghapus peserta. Coba lagi.");
    }
  };

  return (
    <div className="space-y-8">
      {editingPeserta && (
        <EditModal peserta={editingPeserta} onClose={() => setEditingPeserta(null)} />
      )}
      {qrPeserta && (
        <QRModal peserta={qrPeserta} onClose={() => setQrPeserta(null)} />
      )}

      <div>
        <h1 className="text-3xl md:text-4xl font-display font-bold text-foreground mb-1">Dashboard</h1>
        <p className="text-muted-foreground text-sm">
          Ringkasan konsumsi · <span className="font-semibold text-primary">{formatHijriDate(today)}</span>
        </p>
      </div>

      {/* Summary Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-gradient-to-br from-primary/10 to-transparent border-primary/20">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-primary mb-1">Total Peserta</p>
                <h3 className="text-3xl font-display font-bold text-foreground">
                  {isLoadingSummary ? "-" : summary?.totalPeserta || 0}
                </h3>
              </div>
              <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center text-primary">
                <UserCheck size={24} />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-1">Sudah Makan Malam</p>
                <div className="flex items-baseline gap-2">
                  <h3 className="text-3xl font-display font-bold text-success">
                    {isLoadingSummary ? "-" : summary?.makanMalamSudahDiambil || 0}
                  </h3>
                  <span className="text-sm text-muted-foreground font-medium">
                    / {isLoadingSummary ? "-" : summary?.totalPeserta || 0}
                  </span>
                </div>
              </div>
              <div className="w-12 h-12 bg-success/10 rounded-xl flex items-center justify-center text-success">
                <Utensils size={24} />
              </div>
            </div>
            <div className="w-full bg-secondary h-2 mt-4 rounded-full overflow-hidden">
              <div
                className="bg-success h-full transition-all duration-500"
                style={{ width: `${summary?.totalPeserta ? ((summary.makanMalamSudahDiambil / summary.totalPeserta) * 100) : 0}%` }}
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-1">Sudah Sahur</p>
                <div className="flex items-baseline gap-2">
                  <h3 className="text-3xl font-display font-bold text-accent">
                    {isLoadingSummary ? "-" : summary?.sahurSudahDiambil || 0}
                  </h3>
                  <span className="text-sm text-muted-foreground font-medium">
                    / {isLoadingSummary ? "-" : summary?.totalPeserta || 0}
                  </span>
                </div>
              </div>
              <div className="w-12 h-12 bg-accent/10 rounded-xl flex items-center justify-center text-accent">
                <Coffee size={24} />
              </div>
            </div>
            <div className="w-full bg-secondary h-2 mt-4 rounded-full overflow-hidden">
              <div
                className="bg-accent h-full transition-all duration-500"
                style={{ width: `${summary?.totalPeserta ? ((summary.sahurSudahDiambil / summary.totalPeserta) * 100) : 0}%` }}
              />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-red-50 to-transparent border-red-100 dark:from-red-950/20 dark:border-red-900/30">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-destructive mb-1">Belum Makan Malam</p>
                <h3 className="text-3xl font-display font-bold text-destructive">
                  {isLoadingSummary ? "-" : summary?.makanMalamBelumDiambil || 0}
                </h3>
              </div>
              <div className="w-12 h-12 bg-destructive/10 rounded-xl flex items-center justify-center text-destructive">
                <AlertCircle size={24} />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Table */}
      <Card className="border-0 shadow-xl shadow-black/5">
        <CardHeader className="border-b border-border/50 bg-secondary/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <CardTitle>Data Peserta</CardTitle>
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground w-4 h-4" />
            <input
              type="text"
              placeholder="Cari nama, no peserta..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full h-10 pl-9 pr-4 rounded-xl border border-border bg-card text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all shadow-sm"
            />
          </div>
        </CardHeader>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-muted-foreground uppercase bg-secondary/50">
              <tr>
                <th className="px-6 py-4 font-semibold">No. Peserta</th>
                <th className="px-6 py-4 font-semibold">Nama</th>
                <th className="px-6 py-4 font-semibold">No. HP</th>
                <th className="px-6 py-4 font-semibold">Alamat</th>
                <th className="px-6 py-4 font-semibold">Status ID</th>
                <th className="px-6 py-4 font-semibold">Catatan</th>
                <th className="px-6 py-4 font-semibold text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              {isLoadingPeserta ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-muted-foreground">
                    Memuat data peserta...
                  </td>
                </tr>
              ) : filteredPeserta.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-muted-foreground">
                    Tidak ada data peserta yang ditemukan.
                  </td>
                </tr>
              ) : (
                filteredPeserta.map((peserta) => (
                  <tr key={peserta.id} className="hover:bg-secondary/30 transition-colors group">
                    <td className="px-6 py-4 font-medium text-foreground whitespace-nowrap">
                      {peserta.nomorPeserta}
                    </td>
                    <td className="px-6 py-4 font-semibold text-foreground">
                      {peserta.nama}
                    </td>
                    <td className="px-6 py-4 text-muted-foreground">
                      {peserta.nomorHp}
                    </td>
                    <td className="px-6 py-4 text-muted-foreground max-w-[180px] truncate" title={peserta.alamat}>
                      {peserta.alamat}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex gap-2">
                        <Badge variant="outline" className="bg-card">QR</Badge>
                        {peserta.nfcUid ? (
                          <Badge variant="success">NFC</Badge>
                        ) : (
                          <Badge variant="secondary">No NFC</Badge>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-muted-foreground text-xs italic">
                      {peserta.catatan || "-"}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => setQrPeserta(peserta as Peserta)}
                          className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors"
                          title="Lihat QR Code"
                        >
                          <QrCode size={15} />
                        </button>
                        <button
                          onClick={() => setEditingPeserta(peserta as Peserta)}
                          className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-primary/10 text-muted-foreground hover:text-primary transition-colors"
                          title="Edit peserta"
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          onClick={() => handleDelete(peserta as Peserta)}
                          disabled={deleteMutation.isPending}
                          className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors"
                          title="Hapus peserta"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

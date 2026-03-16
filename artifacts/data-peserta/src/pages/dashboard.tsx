import React from "react";
import { useListPeserta, useGetKuponSummary } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, Badge } from "@/components/ui-elements";
import { Search, UserCheck, Utensils, Coffee, AlertCircle } from "lucide-react";
import { getCurrentDateString, formatHijriDate } from "@/lib/utils";

export default function Dashboard() {
  const [search, setSearch] = React.useState("");
  const today = getCurrentDateString();

  const { data: pesertaList = [], isLoading: isLoadingPeserta } = useListPeserta();
  const { data: summary, isLoading: isLoadingSummary } = useGetKuponSummary({ tanggal: today });

  const filteredPeserta = pesertaList.filter(p =>
    p.nama.toLowerCase().includes(search.toLowerCase()) ||
    p.nomorPeserta.includes(search) ||
    p.qrCode.includes(search)
  );

  return (
    <div className="space-y-8">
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
                <th className="px-6 py-4 font-semibold rounded-tl-xl">No. Peserta</th>
                <th className="px-6 py-4 font-semibold">Nama</th>
                <th className="px-6 py-4 font-semibold">No. HP</th>
                <th className="px-6 py-4 font-semibold">Alamat</th>
                <th className="px-6 py-4 font-semibold">Status ID</th>
                <th className="px-6 py-4 font-semibold rounded-tr-xl">Catatan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              {isLoadingPeserta ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-muted-foreground">
                    Memuat data peserta...
                  </td>
                </tr>
              ) : filteredPeserta.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-muted-foreground">
                    Tidak ada data peserta yang ditemukan.
                  </td>
                </tr>
              ) : (
                filteredPeserta.map((peserta) => (
                  <tr key={peserta.id} className="hover:bg-secondary/30 transition-colors">
                    <td className="px-6 py-4 font-medium text-foreground whitespace-nowrap">
                      {peserta.nomorPeserta}
                    </td>
                    <td className="px-6 py-4 font-semibold text-foreground">
                      {peserta.nama}
                    </td>
                    <td className="px-6 py-4 text-muted-foreground">
                      {peserta.nomorHp}
                    </td>
                    <td className="px-6 py-4 text-muted-foreground max-w-[200px] truncate" title={peserta.alamat}>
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

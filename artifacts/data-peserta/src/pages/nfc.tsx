import React, { useState } from "react";
import { useListPeserta, usePairNfc } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, Button, Badge } from "@/components/ui-elements";
import { Smartphone, Wifi, AlertTriangle, CheckCircle2, Search } from "lucide-react";
import { motion } from "framer-motion";

export default function NfcPairing() {
  const { data: pesertaList = [], refetch } = useListPeserta();
  const pairMutation = usePairNfc();
  
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [nfcStatus, setNfcStatus] = useState<"idle" | "scanning" | "success" | "error">("idle");
  const [statusMessage, setStatusMessage] = useState("");
  const [search, setSearch] = useState("");

  const filteredList = pesertaList.filter(p => 
    p.nama.toLowerCase().includes(search.toLowerCase()) || 
    p.nomorPeserta.includes(search)
  ).slice(0, 10); // show top 10 to avoid huge list

  const selectedPeserta = pesertaList.find(p => p.id === selectedId);

  const startNfcScan = async () => {
    if (!selectedId) {
      alert("Pilih peserta terlebih dahulu!");
      return;
    }

    if (!("NDEFReader" in window)) {
      setNfcStatus("error");
      setStatusMessage("Browser/Perangkat tidak mendukung Web NFC. Gunakan Chrome di Android.");
      return;
    }

    try {
      setNfcStatus("scanning");
      setStatusMessage("Silakan tempelkan kartu/gelang NFC ke belakang HP Anda...");
      
      // @ts-ignore - NDEFReader is not in standard TS lib yet
      const ndef = new window.NDEFReader();
      await ndef.scan();
      
      // @ts-ignore
      ndef.onreading = async (event) => {
        const uid = event.serialNumber;
        if (!uid) {
          setNfcStatus("error");
          setStatusMessage("Gagal membaca UID NFC. Coba lagi.");
          return;
        }

        try {
          await pairMutation.mutateAsync({
            data: { pesertaId: selectedId, nfcUid: uid }
          });
          setNfcStatus("success");
          setStatusMessage(`Berhasil menautkan NFC (${uid})`);
          refetch(); // update list to show badge
        } catch (error: any) {
          setNfcStatus("error");
          setStatusMessage(error?.response?.data?.error || "Gagal menyimpan ke database");
        }
      };

      // @ts-ignore
      ndef.onerror = (error) => {
        setNfcStatus("error");
        setStatusMessage(`Error membaca NFC: ${error.message}`);
      };

    } catch (error) {
      setNfcStatus("error");
      setStatusMessage("Gagal memulai NFC. Pastikan NFC aktif.");
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-display font-bold text-foreground mb-2">Pairing NFC</h1>
        <p className="text-muted-foreground">Tautkan kartu atau gelang NFC fisik ke data peserta.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Left: Selection */}
        <Card className="border-0 shadow-lg flex flex-col max-h-[600px]">
          <CardHeader className="bg-secondary/30 border-b border-border/50 pb-4">
            <CardTitle className="text-lg">1. Pilih Peserta</CardTitle>
            <div className="relative mt-3">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground w-4 h-4" />
              <input 
                type="text" 
                placeholder="Cari nama peserta..." 
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full h-10 pl-9 pr-4 rounded-xl border border-border bg-card text-sm focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>
          </CardHeader>
          <div className="flex-1 overflow-y-auto p-2 space-y-1">
            {filteredList.map(p => (
              <div 
                key={p.id}
                onClick={() => { setSelectedId(p.id); setNfcStatus("idle"); setStatusMessage(""); }}
                className={`p-3 rounded-xl cursor-pointer transition-all border ${
                  selectedId === p.id 
                    ? "bg-primary/10 border-primary shadow-sm" 
                    : "border-transparent hover:bg-secondary"
                }`}
              >
                <div className="flex justify-between items-center">
                  <div>
                    <p className={`font-semibold ${selectedId === p.id ? "text-primary" : "text-foreground"}`}>{p.nama}</p>
                    <p className="text-xs text-muted-foreground font-mono">{p.nomorPeserta}</p>
                  </div>
                  {p.nfcUid && <Badge variant="success" className="text-[10px]">Taut</Badge>}
                </div>
              </div>
            ))}
            {filteredList.length === 0 && (
              <div className="p-8 text-center text-muted-foreground text-sm">
                Ketik untuk mencari peserta
              </div>
            )}
          </div>
        </Card>

        {/* Right: Scan Action */}
        <Card className="border-0 shadow-lg bg-gradient-to-b from-card to-secondary/30 relative overflow-hidden">
          <div className="absolute top-0 right-0 p-8 opacity-5">
            <Wifi size={200} />
          </div>
          
          <CardHeader>
            <CardTitle className="text-lg">2. Tap Kartu NFC</CardTitle>
          </CardHeader>
          
          <CardContent className="flex flex-col items-center justify-center pt-8 pb-12 relative z-10 min-h-[400px]">
            {!selectedPeserta ? (
              <div className="text-center text-muted-foreground">
                <Smartphone size={48} className="mx-auto mb-4 opacity-20" />
                <p>Silakan pilih peserta di kolom sebelah kiri.</p>
              </div>
            ) : (
              <div className="w-full flex flex-col items-center">
                <div className="bg-card px-6 py-4 rounded-2xl shadow-sm border border-border w-full text-center mb-8">
                  <p className="text-sm text-muted-foreground mb-1">Target Peserta</p>
                  <h3 className="font-display font-bold text-xl text-primary">{selectedPeserta.nama}</h3>
                  {selectedPeserta.nfcUid && (
                    <p className="text-xs font-mono mt-2 bg-secondary inline-block px-2 py-1 rounded-md">
                      UID Lama: {selectedPeserta.nfcUid}
                    </p>
                  )}
                </div>

                {nfcStatus === "idle" && (
                  <Button size="lg" onClick={startNfcScan} className="w-full max-w-[250px] rounded-full h-14 text-lg group">
                    <Wifi className="mr-2 group-hover:animate-pulse" /> Mulai Tap NFC
                  </Button>
                )}

                {nfcStatus === "scanning" && (
                  <div className="flex flex-col items-center text-center">
                    <motion.div 
                      animate={{ scale: [1, 1.2, 1], opacity: [0.5, 1, 0.5] }} 
                      transition={{ duration: 2, repeat: Infinity }}
                      className="w-24 h-24 bg-primary/20 rounded-full flex items-center justify-center mb-6"
                    >
                      <Wifi className="w-10 h-10 text-primary" />
                    </motion.div>
                    <p className="font-medium text-primary mb-2 animate-pulse">Menunggu Kartu NFC...</p>
                    <p className="text-sm text-muted-foreground">{statusMessage}</p>
                    <Button variant="ghost" className="mt-6" onClick={() => setNfcStatus("idle")}>Batal</Button>
                  </div>
                )}

                {nfcStatus === "success" && (
                  <div className="flex flex-col items-center text-center">
                    <div className="w-20 h-20 bg-success/20 rounded-full flex items-center justify-center mb-4 text-success">
                      <CheckCircle2 size={40} />
                    </div>
                    <p className="font-bold text-success text-lg mb-1">Berhasil!</p>
                    <p className="text-sm text-muted-foreground mb-6">{statusMessage}</p>
                    <Button variant="outline" onClick={() => setNfcStatus("idle")}>Pairing Kartu Lain</Button>
                  </div>
                )}

                {nfcStatus === "error" && (
                  <div className="flex flex-col items-center text-center max-w-[280px]">
                    <div className="w-20 h-20 bg-destructive/10 rounded-full flex items-center justify-center mb-4 text-destructive">
                      <AlertTriangle size={40} />
                    </div>
                    <p className="font-bold text-destructive text-lg mb-1">Gagal</p>
                    <p className="text-sm text-destructive/80 mb-6">{statusMessage}</p>
                    <Button variant="outline" onClick={() => setNfcStatus("idle")}>Coba Lagi</Button>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

import React, { useState } from "react";
import { useCreatePeserta } from "@workspace/api-client-react";
import { useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle, Button, Input, Label } from "@/components/ui-elements";
import { UserPlus, Save, ArrowLeft, QrCode } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";

export default function TambahPeserta() {
  const [, setLocation] = useLocation();
  const createMutation = useCreatePeserta();
  
  const [formData, setFormData] = useState({
    nama: "",
    nomorHp: "",
    alamat: "",
    catatan: ""
  });
  
  const [createdPeserta, setCreatedPeserta] = useState<any>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await createMutation.mutateAsync({
        data: formData
      });
      setCreatedPeserta(res);
      setFormData({ nama: "", nomorHp: "", alamat: "", catatan: "" });
    } catch (error) {
      alert("Gagal menambahkan peserta. Periksa kembali data Anda.");
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => setLocation("/")} className="rounded-full bg-secondary">
          <ArrowLeft size={20} />
        </Button>
        <div>
          <h1 className="text-3xl font-display font-bold text-foreground">Tambah Peserta</h1>
          <p className="text-muted-foreground">Daftarkan peserta itikaf baru ke dalam sistem.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2">
          <Card className="border-0 shadow-lg">
            <CardHeader className="bg-primary/5 border-b border-primary/10">
              <CardTitle className="text-primary flex items-center gap-2">
                <UserPlus size={20} /> Form Pendaftaran
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="space-y-2">
                  <Label htmlFor="nama">Nama Lengkap <span className="text-destructive">*</span></Label>
                  <Input 
                    id="nama" 
                    name="nama" 
                    placeholder="Masukkan nama lengkap" 
                    value={formData.nama}
                    onChange={handleChange}
                    required
                  />
                </div>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div className="space-y-2">
                    <Label htmlFor="nomorHp">Nomor WhatsApp <span className="text-destructive">*</span></Label>
                    <Input 
                      id="nomorHp" 
                      name="nomorHp" 
                      placeholder="Contoh: 08123456789" 
                      value={formData.nomorHp}
                      onChange={handleChange}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="alamat">Alamat Domisili <span className="text-destructive">*</span></Label>
                    <Input 
                      id="alamat" 
                      name="alamat" 
                      placeholder="Kota/Kabupaten" 
                      value={formData.alamat}
                      onChange={handleChange}
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="catatan">Catatan Khusus (Opsional)</Label>
                  <textarea 
                    id="catatan" 
                    name="catatan" 
                    placeholder="Riwayat penyakit, alergi, atau request khusus..." 
                    value={formData.catatan}
                    onChange={handleChange}
                    className="flex min-h-[100px] w-full rounded-xl border-2 border-border bg-background px-4 py-3 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:border-primary focus-visible:ring-4 focus-visible:ring-primary/10 transition-all resize-y"
                  />
                </div>

                <div className="pt-4 border-t border-border flex justify-end">
                  <Button type="submit" size="lg" isLoading={createMutation.isPending} className="w-full sm:w-auto px-10">
                    <Save className="w-5 h-5 mr-2" /> Simpan Data
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>

        <div>
          {createdPeserta ? (
            <Card className="border-2 border-success/30 bg-success/5 shadow-lg shadow-success/10 overflow-hidden sticky top-24">
              <div className="bg-success text-white text-center py-2 font-semibold text-sm">
                Berhasil Didaftarkan!
              </div>
              <CardContent className="p-6 flex flex-col items-center">
                <div className="bg-white p-4 rounded-2xl shadow-sm border border-border mb-4">
                  <QRCodeSVG 
                    value={createdPeserta.qrCode} 
                    size={160}
                    bgColor={"#ffffff"}
                    fgColor={"#022c22"} // very dark green
                    level={"Q"}
                  />
                </div>
                <h3 className="font-display font-bold text-xl text-center mb-1">{createdPeserta.nama}</h3>
                <p className="text-sm font-mono bg-secondary px-3 py-1 rounded-full text-primary font-semibold mb-6">
                  {createdPeserta.nomorPeserta}
                </p>
                <Button variant="outline" className="w-full" onClick={() => window.print()}>
                  Cetak ID Card
                </Button>
              </CardContent>
            </Card>
          ) : (
            <Card className="border-dashed border-2 bg-transparent shadow-none sticky top-24">
              <CardContent className="p-8 flex flex-col items-center justify-center text-center h-64 text-muted-foreground">
                <QrCode className="w-16 h-16 mb-4 opacity-20" />
                <p className="font-medium">QR Code akan muncul di sini setelah data disimpan.</p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

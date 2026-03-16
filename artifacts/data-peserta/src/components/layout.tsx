import React, { useState } from "react";
import { Link, useLocation } from "wouter";
import { Users, QrCode, UserPlus, Smartphone, Download, Menu, X, MoonStar } from "lucide-react";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";

const navItems = [
  { path: "/", label: "Dashboard", icon: Users },
  { path: "/kupon", label: "Scan Kupon", icon: QrCode },
  { path: "/peserta/tambah", label: "Tambah Peserta", icon: UserPlus },
  { path: "/nfc", label: "Pairing NFC", icon: Smartphone },
  { path: "/export", label: "Export Data", icon: Download },
];

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-background flex flex-col md:flex-row font-sans pattern-bg">
      {/* Mobile Header */}
      <div className="md:hidden glass-panel border-b border-white/20 sticky top-0 z-50 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-primary text-white flex items-center justify-center">
            <MoonStar size={18} />
          </div>
          <span className="font-display font-bold text-lg text-primary">Data Itikaf</span>
        </div>
        <button 
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          className="p-2 -mr-2 text-foreground/80 hover:bg-secondary rounded-lg"
        >
          {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* Mobile Menu Dropdown */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="md:hidden fixed inset-x-0 top-[60px] bg-card border-b border-border shadow-2xl z-40 p-4 space-y-2"
          >
            {navItems.map((item) => {
              const isActive = location === item.path;
              return (
                <Link key={item.path} href={item.path} onClick={() => setIsMobileMenuOpen(false)}>
                  <div className={cn(
                    "flex items-center gap-3 px-4 py-3 rounded-xl font-medium transition-all",
                    isActive ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                  )}>
                    <item.icon size={20} className={isActive ? "text-primary" : "text-muted-foreground"} />
                    {item.label}
                  </div>
                </Link>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Desktop Sidebar */}
      <div className="hidden md:flex w-72 flex-col glass-panel border-r border-white/20 sticky top-0 h-screen overflow-y-auto">
        <div className="p-6 pb-2">
          <div className="flex items-center gap-3 mb-8">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-emerald-700 text-white flex items-center justify-center shadow-lg shadow-primary/30">
              <MoonStar size={22} />
            </div>
            <div>
              <h1 className="font-display font-bold text-xl text-foreground leading-tight">Data Itikaf</h1>
              <p className="text-xs text-muted-foreground font-medium">Masjid Management System</p>
            </div>
          </div>
          <nav className="space-y-2">
            {navItems.map((item) => {
              const isActive = location === item.path;
              return (
                <Link key={item.path} href={item.path}>
                  <div className={cn(
                    "flex items-center gap-3 px-4 py-3.5 rounded-xl font-medium transition-all group cursor-pointer relative overflow-hidden",
                    isActive ? "text-primary" : "text-muted-foreground hover:text-foreground"
                  )}>
                    {isActive && (
                      <motion.div layoutId="activeNav" className="absolute inset-0 bg-primary/10 rounded-xl" />
                    )}
                    <item.icon size={20} className={cn("relative z-10 transition-transform group-hover:scale-110", isActive ? "text-primary" : "")} />
                    <span className="relative z-10">{item.label}</span>
                  </div>
                </Link>
              );
            })}
          </nav>
        </div>
        
        <div className="mt-auto p-6">
          <div className="bg-gradient-to-br from-primary to-emerald-800 rounded-2xl p-5 text-white shadow-xl shadow-primary/20 relative overflow-hidden">
            <div className="absolute -right-4 -top-4 opacity-10">
              <MoonStar size={80} />
            </div>
            <h4 className="font-display font-semibold mb-1">Ramadhan 1446 H</h4>
            <p className="text-white/80 text-sm mb-4 leading-relaxed">Sistem manajemen peserta dan konsumsi itikaf.</p>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="flex-1 p-4 md:p-8 md:pt-10 overflow-x-hidden min-w-0">
        <div className="max-w-6xl mx-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={location}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}

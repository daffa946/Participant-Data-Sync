# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Contains a full-stack "Data Peserta Itikaf" - an Islamic retreat (Itikaf) participant management system with coupon tracking for meals (makan malam & sahur), QR code scanning, NFC pairing, and Excel export.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **Frontend**: React + Vite, Tailwind CSS, shadcn/ui, React Query
- **QR Scan**: jsqr library
- **NFC**: Web NFC API (Chrome Android)
- **Excel Export**: SheetJS (xlsx)

## Structure

```text
artifacts-monorepo/
├── artifacts/              # Deployable applications
│   ├── api-server/         # Express API server
│   └── data-peserta/       # React frontend (main app)
├── lib/                    # Shared libraries
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   └── db/                 # Drizzle ORM schema + DB connection
├── scripts/                # Utility scripts
├── pnpm-workspace.yaml     # pnpm workspace config
├── tsconfig.base.json      # Shared TS options
├── tsconfig.json           # Root TS project references
└── package.json            # Root package scripts
```

## Database Schema

### `peserta` table
- `id` - serial PK
- `nama` - participant name
- `nomor_peserta` - auto-generated unique ID (e.g. ITK-0001)
- `nomor_hp` - phone number
- `alamat` - address
- `nfc_uid` - NFC card UID (nullable, set via pairing)
- `qr_code` - unique QR code string (auto-generated)
- `catatan` - optional notes
- `created_at` - timestamp

### `kupon` table
- `id` - serial PK
- `peserta_id` - FK to peserta
- `tanggal` - date (Ramadhan date, resets per day)
- `jenis_kupon` - enum: makan_malam | sahur
- `status_kupon` - enum: belum_diambil | sudah_diambil
- `waktu_pengambilan` - timestamp when claimed (nullable)
- `created_at` - timestamp

## Key Features

1. **Dashboard**: Participant list with search, summary stats (total, makan malam, sahur counts)
2. **Scan Kupon**: QR scanner (camera) + NFC tap + manual input; anti-duplication; per-date reset
3. **Tambah Peserta**: Manual participant registration with auto-generated QR code and No. Peserta
4. **Pairing NFC**: Link NFC card UID to a participant via Web NFC API (Chrome Android)
5. **Export Data**: Download Excel (.xlsx) with participant + coupon status for selected date

## API Endpoints

All under `/api`:
- `GET /peserta` - list all participants
- `POST /peserta` - create participant
- `PUT /peserta/:id` - update participant
- `DELETE /peserta/:id` - delete participant
- `GET /peserta/export?tanggal=YYYY-MM-DD` - export data as JSON for Excel
- `GET /kupon?tanggal=YYYY-MM-DD` - list coupon statuses for date
- `POST /kupon/scan` - scan QR/NFC to claim coupon
- `POST /kupon/reset` - reset coupons for date/type
- `GET /kupon/summary?tanggal=YYYY-MM-DD` - summary stats
- `POST /nfc/pair` - pair NFC UID to participant

## Kupon Logic

- Each participant gets 2 coupon slots per date: makan_malam and sahur
- Once claimed, anti-duplication prevents double-claiming
- System resets per Ramadhan date - a new date = fresh coupons
- Admins can manually reset coupons via the reset button

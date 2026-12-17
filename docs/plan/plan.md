# Rencana Proyek: Perluasan Kantor 3D (24m x 16m) dan Skema Multi-Agent

Tanggal: 2026-12-16
Pemimpin: Orchestrator

## Milestone
1. **M1 — Tata Kelola Multi-Agent & Denah 24m x 16m**
   - Mengadopsi `AGENTS.md`, `agents/*.md`, `docs/plan/`, `docs/layout/`, dan `docs/handoff/` dari `office-3d-agents.zip`.
   - Layout Planner merancang denah 7 ruangan (skala 1 unit = 1 meter, jalur jalan minimal 1,2 meter).
2. **M2 — Ekspansi Tim 5 Agent Inti & Data Ruangan**
   - Menambahkan `layout-planner`, `architecture-modeler`, `scene-engineer`, dan `qa-agent` di samping `orchestrator` pada `src/data/agents.ts` dan `src/data/scenario.ts`.
   - Menambahkan `src/data/rooms.ts` dengan preset kamera seluruh 7 ruangan + tampilan menyeluruh.
3. **M3 — Arsitektur Kantor 3D 24m x 16m & Navigasi Kamera**
   - Memperluas `OfficeScene` menjadi 24m x 16m dengan penamaan mesh per ruangan (`<ruangan>_<bagian>`).
   - Menambahkan 5 karakter 3D beranimasi dengan warna identitas berbeda dan jalur koridor bebas tabrakan.
   - Menambahkan transisi kamera halus per ruangan (`flyToRoom`) dan kontrol UI pemilih ruangan.
4. **M4 — Verifikasi QA, Keamanan, & Laporan Bukti**
   - Menjaga seluruh kontrol keamanan (URL policy, iframe sandbox, PBKDF2 Access Lock, redaksi rahasia, CSP).
   - Menjalankan `tsc`, `vitest`, `vite build`, dan verifikasi browser Playwright lalu menulis `docs/qa/report-2026-12-16.md`.

## Daftar Tugas & Ketergantungan
| ID | Agent | Tugas | Ketergantungan | Status |
|---|---|---|---|---|
| T1 | Layout Planner | Menyusun denah `24m x 16m`, tabel bukaan, dan `floorplan.svg` | - | Selesai |
| T2 | Architecture Modeler | Membangun struktur 7 ruangan cutaway sesuai koordinat denah | T1 | Selesai |
| T3 | Scene Engineer | Memperluas `OfficeScene`, 5 karakter, kamera ruangan, dan kontrol UI | T1, T2 | Selesai |
| T4 | QA Agent | Memverifikasi fungsi, denah, performa, responsivitas, dan menulis laporan | T3 | Selesai |

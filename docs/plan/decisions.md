# Keputusan Arsitektur (Decisions Log)

Tanggal: 2026-12-16
Pemutus: Orchestrator

## D1 — Geometri Prosedural Three.js vs File GLB Eksternal
- **Konteks**: `agents/architecture-modeler.md` dan `agents/scene-engineer.md` menyebut ekspor `.glb` ke `public/models/architecture/`. Sementara proyek `My_Office` saat ini memakai geometri Three.js prosedural (`RoundedBoxGeometry` + `CanvasTexture`) tanpa ketergantungan aset biner eksternal.
- **Keputusan**: Mempertahankan pembangunan geometri prosedural Three.js pada fase ini agar bundel ringan, deterministik, dan aman di bawah CSP ketat, sambil menamai setiap group/mesh sesuai konvensi `<ruangan>_<komponen>` (mis. `meeting_floor`, `lobby_wall_south`) dan menyiapkan folder `public/models/architecture/` untuk aset GLB opsional di fase berikutnya.

## D2 — Kompatibilitas `AGENTS[0]` untuk Pengujian Awal
- **Konteks**: Tes awal (`AgentPopup.test.tsx`, `App.test.tsx`) mengasumsikan `AGENTS[0]` adalah `orchestrator` dengan node `pr-prd` dan langkah skenario awal `Menerima permintaan baru`.
- **Keputusan**: Menempatkan `orchestrator` tetap di indeks `0` dengan mempertahankan ID node dan skenario awal yang kompatibel, lalu menambahkan 4 agent inti lainnya (`layout-planner`, `architecture-modeler`, `scene-engineer`, `qa-agent`) serta langkah kerja multi-agent.

## D3 — Ruang Keamanan & Panel Browser Tengah
- **Keputusan**: Mempertahankan ruang pojok kanan atas (`security`) sebagai ruang operasional keamanan dengan rak server dan workstation pemantau, serta tetap membuka `CenterBrowserPanel` di tab `Pusat Keamanan My_Office` secara bawaan (selain mode `?mode=wallpaper`).

## D4 — Pemetaan Multi-Tim 20 Agen & Alokasi Skill Eksklusif
- **Konteks**: Kantor 3D telah berkembang menjadi studio korporat **44m x 28m** dengan **10 tim** (Orchestrator Suite + 9 tim spesialis multi-agen, total **20 agen**) dan **Ruangan Server MCP**. Sebelumnya spesifikasi di `agents/*.md` masih berjumlah 5 file Fase 1, sedangkan data agen di `src/data/agents.ts` belum memuat daftar skill terpetakan yang tampil di popup agen.
- **Keputusan**:
  1. Melakukan audit menyeluruh terhadap seluruh skill terpasang di direktori `skills/` dan `plugins/` lokal, lalu memetakan **97 skill unik** secara eksklusif (tanpa tumpang tindih antar agen) ke seluruh **20 agen** (4–6 skill terfokus per agen).
  2. Membuat/memperbarui file spesifikasi `agents/<id>.md` untuk seluruh 20 agen dengan frontmatter seragam (`name`, `description`, `mode`, `team`, `room`, `skills`, `tools`), cakupan skill, integrasi MCP, batas folder, dan format output handoff.
  3. Menyimpan data `specFile` dan `skills` (`AgentSkill[]`) di `src/data/agents.ts`, melokalkannya penuh ke ID/EN di `src/i18n/translations.ts`, serta menampilkannya pada `AgentPopup` dalam panel berlipat bertanda segitiga (`▾`/`▸`).
  4. Menambahkan verifikasi otomatis di `src/data/data.test.ts` yang memastikan sinkronisasi 1-ke-1 antara daftar `skills` pada `src/data/agents.ts` dan frontmatter `skills` di `agents/<id>.md`, serta memastikan setiap agen memiliki skill unik tanpa duplikasi lintas tim.
  5. Mempertahankan 4 file Fase 1 (`layout-planner.md`, `architecture-modeler.md`, `scene-engineer.md`, `qa-agent.md`) sebagai arsip historis agar referensi pada `docs/handoff/` lama tidak putus.

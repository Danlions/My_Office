# Desain: Agent Office 3D — Kantor Agen Interaktif

Tanggal: 2026-12-16
Status: draf untuk persetujuan pemilik proyek
Lokasi proyek: `D:\OpenCode\agent-office`

## 1. Maksud & alasan

Pemilik proyek adalah developer yang ingin naik dari "vibe coding" ke **Agentic Builder** —
level 4 pada carousel Dicoding (14 Des 2026): punya ekosistem agen yang merencanakan,
mengeksekusi, dan mengevaluasi kerja, sementara manusia mengawasi dan memberi approval.

Cara belajar yang paling cocok baginya adalah **melihat sistem secara visual sambil
membangunnya sendiri**, tanpa melewatkan dasar. Karena itu proyek ini punya dua peran sekaligus:

1. **Produk**: sebuah kantor agen 3D di web. Dari sudut pandang menyeluruh, tiap komputer
   mewakili satu agen; monitor menunjukkan status kerjanya; mengklik komputer membuka pop up
   detail berisi *mesh jaringan* kerja agen itu — software yang dipakai → proses → alur.
2. **Kendaraan belajar**: setiap lapisan dibangun sendiri, dipahami kenapa-nya, dan diuji
   lewat gerbang kecil sebelum lanjut.

Fase 1 memakai **data simulasi**. Sumber status dirancang sebagai lapisan tersendiri supaya
fase 2 bisa menggantinya dengan agen nyata tanpa membongkar tampilan.

## 2. Tujuan (Fase 1)

1. Aplikasi web jalan di browser (desktop-first, localhost) menampilkan **satu kantor 3D**.
2. POV awal melihat **seluruh kantor**; semua meja dan monitor terbaca tanpa perlu mencari.
3. Tiap komputer = satu agen. Fase 1 dimulai dengan **1 agen: Orchestrator** (lihat §9);
   agen lain ditambahkan kemudian atas permintaan pemilik, cukup lewat data.
4. Monitor menampilkan **status** yang terbaca dari jauh: `off` (mati), `ready`, `working`
   (loading), `done` (ceklis), `error`, `waiting_approval` (menunggu approval manusia).
5. Klik monitor → **pop up detail** agen: nama/peran, status, ringkasan, dan **diagram mesh**
   (node + edge) yang menunjukkan software → proses → alur/artefak, termasuk serah terima
   ke agen lain.
6. **Mode simulasi**: satu skenario kerja berjalan (play / pause / reset); status monitor
   berubah mengikuti skenario; node yang sedang dikerjakan ikut tersorot di diagram;
   di langkah "menunggu approval" simulasi berhenti sampai kamu menekan **Setujui**.
7. **Gerbang belajar**: tiap milestone punya catatan inti singkat + gerbang (menjelaskan
   dengan kata sendiri + satu perubahan kecil tanpa AI). Lulus gerbang = boleh lanjut.
8. Hasil akhir: repo yang jalan, README arsitektur, dan pemilik proyek mampu menjelaskan
   setiap lapisan (3D, data, interaksi, simulasi) dan kenapa dipilih begitu.

## 3. Non-tujuan (Fase 1)

- Tidak memanggil LLM, tidak menjalankan agen nyata, tidak ada orkestrasi sungguhan.
- Tidak ada backend, database, login, multi-user, atau penyimpanan state.
- Bukan editor workflow umum: graf tiap agen ditulis di data, tidak diedit dari UI.
- Bukan 3D realistis/fotorealistis; tanpa model atau aset berbayar.
- Bukan kursus berat; pendidikan formal (Pijak 2027) ditunda oleh pemilik proyek.
- Deploy tidak wajib (localhost cukup); boleh dilakukan setelahnya.

## 4. Anti-tujuan (gagal jika…)

- Aplikasi jalan tetapi pemilik proyek **tidak bisa menjelaskan** cara kerja tiap lapisan
  atau hanya menempel output AI.
- Kantornya bagus tetapi pop up mesh hanya hiasan: isinya tidak terhubung dengan data/status.
- Sudah mengejar agen nyata/backend padahal simulasi dan interaksi dasar belum stabil.
- Komponen UI membaca simulator secara langsung, sehingga sumber status tidak bisa ditukar.

## 5. Batasan & kondisi awal

Baseline pemilik proyek (dari wawancara):

- HTML/CSS; aplikasi desktop & terminal dengan C++ dan Java; JavaScript via bantuan AI.
- React baru setingkat "pernah pakai"; Vite dipakai tetapi belum paham prosesnya.
- Git dasar (push, clone, commit); paham alur deploy, hosting, domain.
- Database: MySQL (XAMPP/HeidiSQL), Firebase, JSON.
- 3D: hanya AutoCAD (belum pernah Three.js/web 3D).
- Editing video: Premiere, CapCut.

Kondisi teknis & ritme:

- Windows; Node.js + browser modern; hanya pustaka gratis/open-source.
- Desktop-first; tanpa backend di Fase 1.
- Belajar "sedikit demi sedikit" di sela membangun: tiap milestone beberapa sesi pendek, tanpa tenggat tetap.
- Bahasa UI: Indonesia. Identifier kode: Inggris.
- AI (asisten) berperan sebagai tutor, arsitek, dan reviewer — bukan pengganti tangan dan
  pemahaman pemilik proyek.

**Pembagian kerja (call saya, pemilik proyek boleh mengoreksi):** rencana yang ditulis nanti
adalah rencana **belajar-membangun yang dijalankan pemilik proyek sendiri**, bukan rencana
implementasi yang dieksekusi AI. AI boleh menghasilkan *scaffolding* — inisialisasi proyek
Vite, konfigurasi (tsconfig, vite.config, setup Vitest), CSS dasar — serta menjelaskan dan
mereview. Pemilik proyek menulis sendiri **kode inti**:

- tipe & data domain (`domain/`, `data/`),
- sumber status & simulasi (`simulation/`),
- layout graf (`domain/graphLayout.ts`),
- `OfficeScene` (scene, kamera, lampu, mesh, loop, raycast) dan tekstur monitor,
- komponen pop up + diagram SVG mesh dan penyambungan state (`ui/`, `App.tsx`).

Deliverable tiap milestone = kode inti karya pemilik proyek + catatan belajar
(`docs/belajar/Mn-*.md`) + daftar gerbang yang harus lulus.

## 6. Pendekatan yang dipertimbangkan

1. **Kelas dulu, proyek belakangan.** (dibuang) Fondasi lengkap sebelum membangun; hasil
   tidak terlihat 4–6 minggu dan terasa seperti kursus berat — bertentangan dengan keinginan
   "belajar sedikit sambil membangun".
2. **Walking skeleton + dasar menempel di tiap potongan.** (dipilih) Versi kurus yang jalan
   dulu, lalu tiap milestone memperdalam satu lapisan; ada catatan inti dan gerbang di akhir
   tiap milestone. Hasil cepat terlihat; dasar dipelajari dalam konteks proyek sendiri.
3. **Hybrid: daftar Pijak 2027 + proyek ini sebagai capstone.** (ditunda atas permintaan
   pemilik proyek) Tetap kompatibel untuk diambil nanti karena milestone-nya sejalan dengan
   kurikulum web dev.

## 7. Keputusan yang sudah diambil pemilik proyek

- Kamera **POV menyeluruh** melihat seluruh kantor; monitor menampilkan status yang berbeda-beda
  (mati, error, ceklis, loading, dan status lain yang sesuai).
- **Klik komputer → pop up detail**; detail berisi mesh jaringan: software yang dipakai,
  proses, dan alurnya (contoh: Agen UI).
- **Simulasi dulu** (opsi C), lalu sumber status ditukar ke agen nyata di fase berikutnya.
- Proyek ini adalah **alat bantu paham + sarana belajar**; hasil visualnya menjadi bukti
  pemahaman.
- Pendaftaran Pijak 2027 **ditunda**.
- Ruang lingkup awal: mulai dari **1 agen (Orchestrator)** dulu; tambahan agen disampaikan
  kemudian oleh pemilik proyek (cukup lewat data).

## 8. Pilihan teknis (usulan — call saya, bisa dikoreksi)

- **Vite + React + TypeScript.** React untuk UI 2D (pop up, legenda, kontrol simulasi);
  TypeScript agar kontrak data agen/status/graph eksplisit dan error cepat ketahuan.
- **Three.js langsung** (modul engine imperatif, mis. `OfficeScene`), bukan React Three Fiber,
  supaya konsep inti 3D (scene, camera, mesh, material, raycast, render loop) terlihat jelas.
- **Data di kode** (`src/data/`): daftar agen + posisi meja, graf kerja tiap agen, skenario
  simulasi. Tidak ada database.
- **Kontrak sumber status & simulasi**:

  ```ts
  type AgentStatus = 'off' | 'ready' | 'working' | 'done' | 'error' | 'waiting_approval'
  type SimulationPhase = 'idle' | 'running' | 'paused' | 'waiting_approval' | 'finished'

  interface AgentState {
    status: AgentStatus
    activeNodeIds: string[]   // node di mesh yang sedang dikerjakan
    note?: string
  }

  interface OfficeSnapshot {
    agents: Record<string, AgentState>
    stepTitle: string | null       // judul langkah skenario yang sedang berjalan
    phase: SimulationPhase | null  // null bila tidak ada simulasi (mis. fase 2)
  }

  // Kontrak baca-saja yang dikenal semua komponen tampilan
  interface OfficeSource {
    getSnapshot(): OfficeSnapshot   // objek stabil untuk useSyncExternalStore
    subscribe(listener: () => void): () => void
  }

  // Kontrak kendali simulasi — dipisah dari OfficeSource
  interface SimulationControls {
    play(): void
    pause(): void
    reset(): void
    approve(): void   // melanjutkan langkah yang sedang menunggu approval
  }

  interface AgentChange {
    agentId: string
    status: AgentStatus
    activeNodeIds: string[]
    note?: string
  }

  interface ScenarioStep {
    id: string
    title: string             // tampil di SimulationBar
    durationMs: number        // lama langkah saat berjalan normal
    changes: AgentChange[]    // satu atau LEBIH agen bisa berubah dalam satu langkah
    waitForApproval?: boolean // jika true, timer berhenti sampai approve() dipanggil
  }
  ```

  `SimulationSource` mengimplementasikan `OfficeSource` **dan** `SimulationControls`.
  Komponen tampilan hanya menerima `OfficeSource`; `SimulationBar` menerima
  `SimulationControls` + snapshot; `App` merangkainya di satu tempat (composition root).
  Fase 2 (belum dibangun): `LiveAgentSource` (hanya `OfficeSource`); bila tidak ada
  `SimulationControls`, `SimulationBar` tidak ditampilkan.
- **Mesh di pop up**: komponen React yang menggambar **SVG** dari data `WorkflowGraph`
  (node: `software`, `process`, `artifact`, `handoff`; edge berarah dengan label opsional),
  dengan layout berlapis kiri→kanan. Tanpa library graf tambahan di Fase 1.
- **Simulasi**: skenario berbasis data — daftar langkah berurutan; tiap langkah boleh
  mengubah satu atau beberapa agen sekaligus (mis. Frontend dan Backend bekerja bersamaan).
  Modul simulasi berjalan dengan timer dan memancarkan snapshot; langkah bertanda
  `waitForApproval` berhenti sampai `approve()` dipanggil.
- **Tes**: Vitest untuk logika murni (validasi data, transisi simulasi, layout graf).
  Verifikasi visual manual di browser.
- **Struktur folder usulan** (boleh disempurnakan saat perencanaan):

  ```
  agent-office/
    docs/
      superpowers/specs/2026-12-16-agent-office-3d-design.md
      belajar/M0-...md ... M4-...md
    src/
      main.tsx, App.tsx
      domain/types.ts, graphLayout.ts
      data/agents.ts, scenario.ts
      simulation/SimulationSource.ts
      office3d/OfficeScene.ts, monitorTexture.ts
      ui/AgentPopup.tsx, WorkflowMesh.tsx, StatusLegend.tsx, SimulationBar.tsx
    tests/
  ```

## 9. Konten awal yang diusulkan

**Agen & meja (Fase 1):** mulai dengan **1 agen — Orchestrator** (koordinator tugas).
Agen lain (UI/UX, Frontend, Backend, QA, DevOps) belum dibuat; ditambahkan nanti atas
permintaan pemilik, cukup lewat data (satu entri `Agent` + meja + graf). Ruangan 3D dan
meja dibangun dari data, jadi agen kedua cukup menambah entri.

Isi mesh — **Orchestrator**:

- **Software**: papan tugas, dokumen PRD, asisten LLM.
- **Proses**: terima permintaan → susun PRD → pecah jadi daftar tugas → minta approval
  manusia → pantau & evaluasi.
- **Alur/artefak**: permintaan masuk → PRD → daftar tugas → (menunggu approval) →
  laporan ceklis.

Agen lain nanti mengikuti pola yang sama (software → proses → alur/artefak + serah terima).

**Status monitor:**

| Status | Arti | Tampilan layar |
|---|---|---|
| `off` | komputer mati / agen nonaktif | gelap |
| `ready` | siap, belum ada tugas | tenang (mis. biru/abu) |
| `working` | sedang mengerjakan (loading) | sorot aktif + indikator berputar |
| `done` | selesai | ceklis |
| `error` | gagal | merah, tanda seru |
| `waiting_approval` | menunggu approval manusia | jeda/“menunggu” |

Warna, ikon, dan animasi konkret ditentukan builder; yang wajib: **terbedakan dari jauh**,
konsisten dengan legenda, dan ikon + warna (tidak bergantung warna saja).

**Skenario simulasi Fase 1 (bentuk):** satu tugas untuk Orchestrator — terima permintaan →
susun PRD → pecah jadi daftar tugas → `waiting_approval` (simulasi **berhenti** sampai
pemilik menekan tombol **Setujui** di `SimulationBar`) → pantau & evaluasi → `done`.
Durasi total kira-kira 30–45 detik (di luar waktu menunggu approval), lalu berhenti di
keadaan akhir. Detail judul, urutan, dan angkanya diserahkan ke builder.
Saat agen lain ditambahkan nanti, skenario dapat diperluas (satu langkah boleh mengubah
beberapa agen sekaligus).

## 10. Model pembelajaran & gerbang (ringkas)

| Milestone | Fokus | Hasil yang jalan | Gerbang (lulus jika…) |
|---|---|---|---|
| M0 | Node, Vite, struktur React+TS, Git | Halaman placeholder "Agent Office" | Menjelaskan dev vs build, komponen/state/props, peran TS; menambah 1 elemen teks tanpa AI |
| M1 | Three.js: scene, camera, lampu, mesh, loop | Kantor 3D POV penuh (belum berstatus) | Menjelaskan scene-graph, mesh/material, camera, render loop; memindah 1 meja lewat kode tanpa AI |
| M2 | Kontrak data agen & status | Monitor menampilkan status dari data + legenda | Menambah agen/status lewat data saja; menjelaskan aliran data ke monitor |
| M3 | Raycast, pop up React, diagram SVG mesh | Klik monitor → pop up detail + mesh; node aktif tersorot | Menjelaskan raycast & sinkronisasi state React↔3D; mengubah 1 node/edge di data dan melihat hasilnya |
| M4 | `OfficeSource` + simulasi + penutup | Skenario play/pause/reset + tombol Setujui, transisi status, README | Menjelaskan kenapa UI tidak tahu soal simulator & cara menukar source di fase 2; menambah 1 langkah skenario |

Aturan singkat: di awal tiap milestone tersedia catatan belajar singkat (`docs/belajar/`);
kode inti ditulis sendiri oleh pemilik proyek (AI boleh menjelaskan dan mereview);
gerbang harus lulus sebelum milestone berikutnya.

## 11. Yang diserahkan ke builder

- Gaya visual kantor (palet, low-poly, pencahayaan) dan tata letak 6 meja.
- Bentuk konkret tiap ikon/tampilan status dan animasinya.
- Tata letak pop up (mis. panel samping yang menimpa kanvas) dan komposisi diagram mesh.
- Algoritma layout berlapis dan detail kecil SVG.
- Skenario simulasi lengkap (langkah, durasi, judul) beserta isi mesh 5 agen lainnya.
- Struktur folder, penamaan, cakupan tes yang wajar.
- Kontrol kamera tambahan (orbit/zoom ringan + reset) — opsional, selama POV awal tetap menyeluruh.

## 12. Ukuran pekerjaan

Ini **proyek** (bukan perubahan kecil): lima milestone (M0–M4), masing-masing beberapa sesi
belajar-membangun. Fase 1 dinyatakan selesai bila Tujuan 1–8 terpenuhi dan semua gerbang lulus.

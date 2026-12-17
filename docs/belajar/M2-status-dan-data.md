# M2 — Kontrak data agen, status, monitor, dan legenda

## Inti yang perlu dipahami

- **Data adalah satu-satunya sumber kebenaran.** `src/data/agents.ts` mendefinisikan `AGENTS`:
  identitas agen, posisi meja (`desk { x, z }`), dan graf alur kerja (`nodes`, `edges`).
  `src/domain/types.ts` adalah kontrak tipe yang dipakai semua lapisan.
- **Presentasi status terpusat.** `getStatusDisplay(status)` di
  `src/domain/statusPresentation.ts` mengembalikan `{ label, symbol, color }`. Monitor 3D,
  legenda, dan pop up semuanya membaca dari fungsi yang sama — tidak ada warna/label yang
  ditulis ulang di komponen.
- **Validasi data.** `validateAgents` memeriksa id agen ganda, graf kosong, id node ganda,
  dan edge yang menunjuk node tak dikenal. Tes `src/data/data.test.ts` menjalankan validasi
  terhadap `AGENTS`, jadi data yang salah langsung gagal saat `npm test`.
- **Kanvas 2D → tekstur 3D.** `monitorTexture.ts` menggambar status ke `<canvas>` 256×192
  (warna latar = warna status, simbol besar, label di bawah). `OfficeScene` membungkusnya
  menjadi `THREE.CanvasTexture` dan memasangnya ke `MeshBasicMaterial` layar monitor.
  Saat state berubah: `update(states)` menggambar ulang kanvas lalu `texture.needsUpdate = true`.
- **Aliran data:** `snapshot.agents` → `OfficeCanvas` → `useEffect` → `scene.update(states)`
  → `drawMonitor` → tekstur monitor. UI React tidak menyentuh WebGL secara langsung.

## Status yang dipakai

| Status | Label | Simbol | Warna |
|---|---|---|---|
| `off` | Mati | ⏻ | `#374151` |
| `ready` | Siaga | ● | `#2563eb` |
| `working` | Memuat | ◌ | `#d97706` |
| `done` | Selesai | ✓ | `#16a34a` |
| `error` | Error | ! | `#dc2626` |
| `waiting_approval` | Menunggu approval | ⏸ | `#7c3aed` |

## Latihan tanpa AI

1. Tambah agen kedua di `src/data/agents.ts` (mis. `id: 'riset'`, `desk: { x: 3.2, z: 0 }`,
   1 node + tanpa edge) lalu jalankan `npm test` dan `npm run dev` — meja & monitor baru
   muncul tanpa mengubah `OfficeScene` atau React.
2. Ubah warna status `ready` di `statusPresentation.ts` — legenda dan monitor ikut berubah.

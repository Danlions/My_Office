# Denah Kantor Korporat 3D (34m x 22m)

Skala: **1 unit = 1 meter**.
Rentang koordinat global: **X = -17,0 .. +17,0** (lebar 34 m), **Z = -11,0 .. +11,0** (kedalaman 22 m).
Sumber kebenaran tunggal koordinat & kotak halangan: [`src/data/officeLayout.ts`](../../src/data/officeLayout.ts).

## Asumsi & Standar Arsitektur
- **Tinggi plafon / dinding penuh**: `3,30 m` (dinding belakang utara dan dinding barat penuh; dinding depan selatan dan dinding timur cutaway `0,75 m - 1,25 m` agar seluruh interior terbaca dari kamera isometrik).
- **Tebal dinding solid**: `0,20 m - 0,24 m`; **partisi kaca berbingkai aluminium gelap**: tinggi `2,80 m - 2,90 m`, tebal `0,10 m`, dilengkapi pita buram privasi.
- **Koridor lega minimal `>= 1,50 m` (tanpa ruang buntu)**:
  - Koridor Utama Timur-Barat (`Z = -4,2 .. -1,6`): lebar **`2,60 m`**, dibagi 2 lajur lalu lintas anti-tabrakan (lajur arah barat `Z = -3,35`, lajur arah timur `Z = -2,45`).
  - Koridor Tulang Punggung Utara-Selatan (`X = -1,5 .. +1,5`): lebar **`3,00 m`** (lajur arah utara `X = +0,55`, arah selatan `X = -0,55`).
  - Koridor Melintang Lobby Utara (`Z = +4,0 .. +6,8`): lebar **`2,80 m`**, menghubungkan `team-docs`, Koridor Tengah, dan `security`.
- **Material lantai**: parket kayu oak hangat pada koridor & ruang spesialis, batu/marmer travertine terang di Lobby & Auditorium, ubin terrazzo di Pantry, serta karpet akustik di Ruang Meeting Utama, Ruang Orchestrator, dan Security Ops.

## Tabel Ruangan & Koordinat Sudut (11 Ruangan)
| ID Ruangan | Nama | Ukuran (m) | Rentang X | Rentang Z | Fungsi & Properti Khas |
|---|---|---|---|---|---|
| `meeting` | Ruang Meeting Utama | 9,5 x 6,8 | `-17,0 .. -7,5` | `-11,0 .. -4,2` | Meja rapat walnut `5,2 x 1,5 m`, 8 kursi (6 agen aktif + 2 cadangan), papan tulis & layar presentasi, titik presentasi `(-8,6, -9,2)` |
| `orchestrator-suite` | Ruang Orchestrator | 6,5 x 6,8 | `-7,5 .. -1,0` | `-11,0 .. -4,2` | Executive Command Suite berpartisi kaca, meja komando multi-monitor, kursi kulit eksekutif, sudut briefing bundar |
| `pantry` | Dapur Kantor / Pantry | 6,5 x 6,8 | `-1,0 .. +5,5` | `-11,0 .. -4,2` | Coffee bar, mesin espresso, wastafel, kulkas stainless, dispenser galon, meja island bar + 3 kursi tinggi |
| `auditorium` | Auditorium / Town Hall | 11,5 x 6,8 | `+5,5 .. +17,0` | `-11,0 .. -4,2` | Lantai marmer, dinding slat kayu akustik, panggung kayu, podium, layar lebar Town Hall, 12 kursi penonton (3 baris rapi) |
| `team-3d` | Tim 3D Modeling | 7,75 x 5,6 | `-17,0 .. -9,25` | `-1,6 .. +4,0` | Workstation dual-monitor + rak pajang referensi aset 3D (torus knot, icosahedron, maket) |
| `team-video` | Tim Editing & Video | 7,75 x 5,6 | `-9,25 .. -1,5` | `-1,6 .. +4,0` | Suite editing, monitor timeline & color grading, lampu studio softbox ber-tripod, rak peralatan |
| `team-research` | Tim Researcher | 7,75 x 5,6 | `+1,5 .. +9,25` | `-1,6 .. +4,0` | Meja riset, 2 rak buku referensi tinggi, papan catatan pinboard dinding |
| `team-ppt` | Tim PPT & Presentasi | 7,75 x 5,6 | `+9,25 .. +17,0` | `-1,6 .. +4,0` | Meja desain slide, layar pratinjau presentasi layar lebar |
| `team-docs` | Tim Laporan & Dokumentasi | 10,5 x 7,0 | `-17,0 .. -6,5` | `+4,0 .. +11,0` | Meja analitik, 4 lemari arsip baja rapi, stasiun printer & rak dokumen |
| `lobby` | Lobby & Resepsionis | 13,0 x 7,0 | `-6,5 .. +6,5` | `+4,0 .. +11,0` | Lantai marmer elegan, pintu masuk utama `4,4 m`, meja resepsionis marmer-walnut beraksen kuningan, sofa tunggu |
| `security` | Ruang Security Ops | 10,5 x 7,0 | `+6,5 .. +17,0` | `+4,0 .. +11,0` | Siap untuk agen keamanan masa depan: 3 rak server menyala, meja pantau SOC dual-monitor, rak dokumen |

## Posisi Workstation & Kursi Meeting Agen (Anti-Tabrakan)
| Agent | Ruangan | Meja `(x, z)` | Kursi Kerja `(x, z)` | Kursi Meeting Saat Offline `(x, z)` |
|---|---|---|---|---|
| Orchestrator | `orchestrator-suite` | `(-5.0, -8.2)` | `(-5.0, -7.1)` | `(-10.75, -8.9)` |
| Tim 3D Modeling | `team-3d` | `(-13.6, 0.9)` | `(-13.6, 2.0)` | `(-12.10, -8.9)` |
| Tim Editing & Video | `team-video` | `(-5.8, 0.9)` | `(-5.8, 2.0)` | `(-13.45, -8.9)` |
| Tim Researcher | `team-research` | `(5.8, 0.9)` | `(5.8, 2.0)` | `(-14.80, -8.9)` |
| Tim PPT & Presentasi | `team-ppt` | `(13.6, 0.9)` | `(13.6, 2.0)` | `(-12.10, -5.9)` |
| Tim Laporan & Dokumentasi | `team-docs` | `(-11.8, 7.2)` | `(-11.8, 8.3)` | `(-13.45, -5.9)` |

## Preset Kamera Ruangan (12 Preset)
- `overview`: posisi `[21.5, 20.5, 24.5]`, target `[0, 0.7, 0.2]`
- `orchestrator-suite`: posisi `[-0.8, 7.6, -0.2]`, target `[-4.4, 1.0, -7.8]`
- `team-3d`: posisi `[-8.2, 7.2, 7.4]`, target `[-13.4, 0.9, 1.1]`
- `team-video`: posisi `[-0.8, 7.2, 7.4]`, target `[-5.6, 0.9, 1.1]`
- `team-research`: posisi `[10.4, 7.2, 7.4]`, target `[5.8, 0.9, 1.1]`
- `team-ppt`: posisi `[18.2, 7.2, 7.4]`, target `[13.5, 0.9, 1.1]`
- `team-docs`: posisi `[-6.4, 7.8, 14.8]`, target `[-12.0, 0.9, 7.4]`
- `security`: posisi `[17.4, 7.8, 14.8]`, target `[12.0, 0.9, 7.4]`
- `meeting`: posisi `[-6.2, 8.6, 0.8]`, target `[-12.4, 0.9, -7.5]`
- `auditorium`: posisi `[16.8, 8.8, 2.2]`, target `[11.6, 1.0, -7.6]`
- `pantry`: posisi `[5.4, 7.2, -0.4]`, target `[2.2, 1.0, -8.0]`
- `lobby`: posisi `[4.8, 7.8, 17.6]`, target `[0.0, 0.8, 8.2]`

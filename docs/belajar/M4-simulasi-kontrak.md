# M4 — Sumber status, kontrak `OfficeSource`, dan simulasi

## Inti yang perlu dipahami

- **Snapshot stabil.** `OfficeSource.getSnapshot()` mengembalikan objek yang sama selama
  tidak ada perubahan. Ini syarat `useSyncExternalStore` (React) supaya tidak render
  berulang tanpa henti. Setiap perubahan membuat objek snapshot **baru** lalu memberi tahu
  semua listener (`subscribe`).
- **Kontrak baca vs kendali dipisah:**
  - `OfficeSource` (baca-saja): `getSnapshot()`, `subscribe()` — dikenal semua komponen tampilan.
  - `SimulationControls` (kendali): `play()`, `pause()`, `reset()`, `approve()` — hanya
    dipakai `SimulationBar` dan dirakit `App`.
  - `SimulationSource` mengimplementasikan keduanya. Fase 2 cukup membuat `LiveAgentSource`
    yang hanya implements `OfficeSource`, lalu tukar di `main.tsx`; tanpa `controls`,
    `SimulationBar` tidak dirender. **UI tidak pernah tahu** ada simulator di belakangnya.
- **State machine fase:** `idle → running → (paused ↔ running) → waiting_approval → running
  → … → finished`, dan `reset()` dari fase mana pun kembali ke `idle`.
- **Timer & sisa waktu.** Saat langkah mulai: `remainingMs = durationMs`,
  `timerStartedAt = Date.now()`, lalu `setTimeout`. Saat `pause()`:
  `remainingMs -= Date.now() - timerStartedAt` dan timer dibersihkan. Saat `play()` dari
  `paused`: jadwalkan ulang dengan `remainingMs`. Langkah `waitForApproval` tidak memakai
  timer sama sekali — hanya `approve()` yang melanjutkan.
- **Perintah tidak berlaku = no-op.** `play()` saat `running`, `pause()` saat bukan `running`,
  `approve()` saat bukan `waiting_approval` tidak melakukan apa-apa — mencegah timer ganda.
- **Validasi skenario** (`validateScenario`) memastikan id langkah unik, aturan durasi
  (`waitForApproval` → `durationMs` 0; lainnya > 0), serta agen & node yang disebut memang ada.

## Alur Fase 2 (belum dibuat)

```
main.tsx Fase 1:  new SimulationSource(AGENTS, SCENARIO)  → <App source={source} controls={source} />
main.tsx Fase 2:  new LiveAgentSource(...)                → <App source={liveSource} />   (bar hilang)
```

# Agent Office 3D — Fase 1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Cara eksekusi rencana ini (khusus proyek ini):** ini rencana **belajar-membangun** yang dijalankan pemilik proyek sendiri dengan AI sebagai tutor/arsitek/reviewer (lihat Spec §5). *Scaffolding* (package.json, config, index.html, styles dasar) boleh dihasilkan AI lalu dijalankan & dipahami pemilik. **Kode inti** (types, data, simulation, graphLayout, OfficeScene, monitorTexture, WorkflowMesh, AgentPopup, SimulationBar, wiring App) ditulis pemilik. Tutor menulis catatan `docs/belajar/Mn-*.md` di awal tiap milestone dan memandu gerbang.

**Goal:** Kantor agen 3D di web (Fase 1, 1 agen: Orchestrator): POV seluruh kantor, monitor menampilkan status dari data, klik monitor membuka pop up berisi mesh software→proses→alur, dan simulasi berjalan dengan play/pause/reset + tombol Setujui.

**Architecture:** Data di kode (`domain/types.ts`, `data/agents.ts`, `data/scenario.ts`) adalah sumber kebenaran. `SimulationSource` mengimplementasikan `OfficeSource` (baca-saja untuk tampilan) + `SimulationControls` (kendali). `App` merangkai semuanya: `OfficeCanvas` → `OfficeScene` (Three.js imperatif) untuk 3D, komponen React/SVG untuk pop up & mesh, dan `SimulationBar`. Fase 2 cukup menukar source di `main.tsx`.

**Tech Stack:** Vite, React, TypeScript (strict), Three.js (langsung, tanpa React Three Fiber), Vitest + jsdom + Testing Library. Tanpa backend, tanpa database, tanpa library graf.

**Spec:** `docs/superpowers/specs/2026-12-16-agent-office-3d-design.md`

## Global Constraints

- Desktop-first, localhost; hanya pustaka gratis/open-source; tanpa backend/database/login.
- Bahasa UI: Indonesia. Identifier kode: Inggris.
- Vite + React + TypeScript `strict`; Three.js langsung; Vitest + jsdom + `@testing-library/react`; tanpa library graf tambahan.
- Fase 1 hanya 1 agen: `orchestrator`. Tambahan agen nanti hanya lewat data.
- Label & warna status (persis):
  `off` = "Mati", simbol `⏻`, `#374151` · `ready` = "Siaga", `●`, `#2563eb` · `working` = "Memuat", `◌`, `#d97706` · `done` = "Selesai", `✓`, `#16a34a` · `error` = "Error", `!`, `#dc2626` · `waiting_approval` = "Menunggu approval", `⏸`, `#7c3aed`.
- Komponen tampilan hanya menerima `OfficeSource` (lewat `App`/`useOfficeSnapshot`); `SimulationBar` menerima `SimulationControls` + snapshot; `AppProps = { source: OfficeSource; controls?: SimulationControls }`.
- Langkah `waitForApproval: true` wajib `durationMs: 0`; langkah biasa wajib `durationMs > 0`.
- Perintah: `npm test` (= `vitest run`), `npm run build` (= `tsc --noEmit && vite build`), `npm run dev`.
- Tiap milestone: catatan belajar + **gerbang lulus** (jelaskan dengan kata sendiri + satu perubahan kecil tanpa AI) sebelum lanjut. Commit di akhir tiap task; gate di-commit terpisah (`gate: MN`).
- Jangan pakai git identity global paksa; jika commit gagal karena identitas, set lokal di repo ini.

## Review Focus

1. Klik monitor lain / area kosong / Esc / tombol Tutup saat pop up terbuka → pilihan berganti atau tertutup dengan benar, tanpa error. *(checklist manual Task 8)*
2. Jeda di tengah langkah lalu lanjut → sisa waktu dipertahankan; Reset kapan pun menghentikan timer dan semua agen kembali `off`. *(tes Task 9)*
3. Setujui di luar fase `waiting_approval`, atau Main saat `running`/`waiting_approval` → no-op, tidak ada timer ganda. *(tes Task 9)*
4. Menambah agen kedua hanya lewat `data/agents.ts` → meja & monitor ikut muncul tanpa menyentuh kode 3D/UI; id agen/node asing di skenario ditolak `validateScenario`. *(gerbang M2 Task 5 + tes Task 9)*
5. Resize jendela & mount ganda StrictMode → kanvas mengikuti ukuran, tidak ada renderer/timer bocor, console bersih. *(checklist manual Task 2, Task 10, Task 11)*

---

## Task 1: Scaffold proyek + halaman placeholder (M0)

**Files:**
- Create: `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `src/main.tsx`, `src/App.tsx`, `src/App.test.tsx`, `src/styles.css`, `docs/belajar/M0-fondasi.md`

**Interfaces:**
- Consumes: —
- Produces: `export default function App(): ReactElement` dirender `main.tsx` ke `#root`; memuat `<h1>Agent Office</h1>`.

- [ ] **Step 1: Tutor menulis `docs/belajar/M0-fondasi.md` dan menjelaskan** — Node/npm, Vite dev server vs build, alur `index.html → main.tsx → App.tsx`, komponen/props/state, tipe TypeScript, git branch & commit. *(Scaffolding boleh dikerjakan AI; pemilik menjalankan dan memahami tiap perintah.)*
- [ ] **Step 2: Buat `package.json` + pasang dependensi.**

```json
{
  "name": "agent-office",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc --noEmit && vite build",
    "preview": "vite preview",
    "test": "vitest run"
  }
}
```

Run: `npm install react react-dom three` lalu `npm install -D vite @vitejs/plugin-react typescript @types/react @types/react-dom @types/three vitest jsdom @testing-library/react`
Expected: `node_modules` terbentuk, tanpa error.

- [ ] **Step 3: Tulis `vite.config.ts`, `tsconfig.json`, `index.html`.**

```ts
// vite.config.ts
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react()],
  test: { environment: 'jsdom' },
})
```

`tsconfig.json`: `target ES2022`, `lib ["ES2022","DOM","DOM.Iterable"]`, `module ESNext`, `moduleResolution "bundler"`, `jsx "react-jsx"`, `strict true`, `noEmit true`, `skipLibCheck true`, `types ["vite/client"]`, `include ["src"]`.
`index.html`: `<html lang="id">`, `<title>Agent Office</title>`, `<div id="root"></div>`, `<script type="module" src="/src/main.tsx"></script>`.

- [ ] **Step 4: Tulis tes gagal `src/App.test.tsx`.**

```tsx
// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import App from './App'

afterEach(cleanup)

describe('App', () => {
  it('menampilkan judul Agent Office', () => {
    render(<App />)
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Agent Office')
  })
})
```

- [ ] **Step 5: Jalankan tes untuk memastikan gagal.**
Run: `npm test` — Expected: FAIL (modul `./App` belum ada).

- [ ] **Step 6: Implementasi minimal `src/App.tsx`, `src/main.tsx`, `src/styles.css`.**
`App.tsx`: `export default function App()` → `<main><h1>Agent Office</h1></main>`.
`main.tsx`: `createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)` + import `./styles.css`.
`styles.css`: reset dasar; `html, body, #root { height: 100%; margin: 0; }`.

- [ ] **Step 7: Jalankan tes, build, dan dev — pastikan lulus.**
Run: `npm test` → PASS (1 tes). `npm run build` → PASS. `npm run dev` → buka URL di browser, judul "Agent Office" tampil, console bersih.

- [ ] **Step 8: Commit.**
Run: `git add -A && git commit -m "chore: scaffold Vite React TS Agent Office"`

- [ ] **Step 9: Gerbang M0.** Tutor bertanya: (a) beda `npm run dev` vs `npm run build`? (b) apa itu komponen, props, state? (c) kenapa TypeScript membantu kontrak data? Lalu pemilik menambah satu `<p>` teks di `App.tsx` **tanpa AI**, melihatnya di browser, lalu commit: `git add -A && git commit -m "gate: M0"`.

---

## Task 2: Ruangan kantor 3D POV + meja dari data (M1)

**Files:**
- Create: `src/domain/types.ts`, `src/data/agents.ts`, `src/office3d/OfficeScene.ts`, `src/ui/OfficeCanvas.tsx`, `docs/belajar/M1-threejs-dasar.md`
- Modify: `src/App.tsx`, `src/App.test.tsx`, `src/styles.css`

**Interfaces:**
- Consumes: `App` (Task 1)
- Produces:
  - `src/domain/types.ts`: persis blok tipe di Spec §8 (`AgentStatus`, `NodeKind`, `GraphNode`, `GraphEdge`, `WorkflowGraph`, `DeskPosition`, `Agent`, `AgentState`, `SimulationPhase`, `OfficeSnapshot`, `AgentChange`, `ScenarioStep`, `OfficeSource`, `SimulationControls`).
  - `export const AGENTS: Agent[]` — satu agen `orchestrator`.
  - `export class OfficeScene { constructor(options: { container: HTMLElement; agents: Agent[] }); dispose(): void }` (diperluas Task 4 & 6).
  - `export function OfficeCanvas(props: { agents: Agent[] }): ReactElement` (diperluas Task 4 & 6).

- [ ] **Step 1: Tutor menulis `docs/belajar/M1-threejs-dasar.md` dan menjelaskan** — scene, camera, renderer, mesh = geometry + material, lampu, render loop, resize.

- [ ] **Step 2: Tulis `src/domain/types.ts`** sesuai Spec §8 (salin tipe persis).

- [ ] **Step 3: Tulis `src/data/agents.ts`** — Orchestrator dengan mesh lengkap (dipakai Task 7+):
  - `id: 'orchestrator'`, `name: 'Orchestrator'`, `role: 'Koordinator tugas'`, `summary: 'Menerima permintaan, menyusun PRD, memecahnya menjadi tugas, meminta approval manusia, lalu memantau sampai selesai.'`, `desk: { x: 0, z: 0 }`.
  - Node `graph.nodes` (id | kind | label | column | detail):
    `sw-papan | software | Papan tugas | 0 | Tempat tiket tugas dicatat dan dipantau` ·
    `sw-prd | software | Dokumen PRD | 0 | Tempat menulis dokumen kebutuhan produk` ·
    `sw-llm | software | Asisten LLM | 0 | Dipakai menyusun draft PRD dan memecah tugas` ·
    `pr-terima | process | Terima permintaan | 1 | Membaca permintaan masuk dan tujuannya` ·
    `pr-prd | process | Susun PRD | 1 | Menulis kebutuhan, ruang lingkup, kriteria selesai` ·
    `pr-pecah | process | Pecah tugas | 1 | Memecah PRD menjadi daftar tugas` ·
    `pr-approval | process | Minta approval | 1 | Berhenti dan menunggu persetujuan manusia` ·
    `pr-evaluasi | process | Pantau & evaluasi | 1 | Memeriksa hasil kerja lalu menutup tugas` ·
    `ar-prd | artifact | PRD | 2 | Dokumen kebutuhan produk yang disetujui` ·
    `ar-tugas | artifact | Daftar tugas | 2 | Tiket tugas turunan dari PRD` ·
    `ar-ceklis | artifact | Laporan ceklis | 2 | Ringkasan hasil dan bukti tugas selesai`.
  - Edge `graph.edges` (from→to, label opsional):
    `sw-prd→pr-prd` ('template') · `sw-llm→pr-prd` ('draft') · `sw-llm→pr-pecah` ('bantu pecah') · `sw-papan→pr-pecah` ('tiket') · `sw-papan→pr-evaluasi` ('status') · `pr-terima→pr-prd` · `pr-prd→ar-prd` · `pr-prd→pr-pecah` · `pr-pecah→ar-tugas` · `pr-pecah→pr-approval` · `pr-approval→pr-evaluasi` · `pr-evaluasi→ar-ceklis`.

- [ ] **Step 4: Perbarui `src/App.test.tsx`** — tambah mock modul sebelum import:

```tsx
vi.mock('./office3d/OfficeScene', () => ({
  OfficeScene: class { update() {} selectAgent() {} dispose() {} },
}))
```
(Import `vi` dari `vitest`. Mock sengaja sudah memuat `update`/`selectAgent` untuk Task 4 & 6. Tes tetap: judul "Agent Office" tampil.)

- [ ] **Step 5: Jalankan `npm test` — Expected: FAIL** (`OfficeScene` belum ada).

- [ ] **Step 6: Implementasi `src/office3d/OfficeScene.ts`.**
  - `new THREE.WebGLRenderer({ antialias: true })`, `setPixelRatio(Math.min(devicePixelRatio, 2))`, `<canvas>` di-append ke `options.container`; `setSize` mengikuti ukuran container; update lagi saat `window` resize.
  - Ruangan low-poly: lantai 12×9 di `y=0`, tiga dinding (belakang, kiri, kanan), `HemisphereLight` + `DirectionalLight`; background & fog opsional.
  - Kamera `PerspectiveCamera(50, aspect, 0.1, 100)` di posisi ±`(0, 8, 11)` melihat `(0, 1, 0)` sehingga seluruh ruangan + meja terlihat di POV awal.
  - Untuk **setiap** `agent` di `options.agents`: bangun satu set meja di `(agent.desk.x, 0, agent.desk.z)` — daun meja, kaki, dudukan monitor, layar monitor berupa `PlaneGeometry` ber-material gelap (`#111827`, `MeshBasicMaterial`) dengan `mesh.userData.agentId = agent.id`; simpan layar di array `monitorMeshes: THREE.Mesh[]` (diubah ke kanvas status di Task 4).
  - Render loop: `requestAnimationFrame` → `renderer.render(scene, camera)`.
  - `dispose()`: `cancelAnimationFrame`, hapus listener resize, `renderer.dispose()`, buang `renderer.domElement` dari container.

- [ ] **Step 7: Implementasi `src/ui/OfficeCanvas.tsx`.** `containerRef` + `useEffect(() => { const scene = new OfficeScene({ container, agents }); return () => scene.dispose() }, [agents])`; render `<div ref={containerRef} className="office-canvas" />`. CSS: `.office-canvas` mengisi layar (`position:fixed; inset:0`).

- [ ] **Step 8: `src/App.tsx`** render `<OfficeCanvas agents={AGENTS} />` + judul overlay.

- [ ] **Step 9: Verifikasi manual di browser (`npm run dev`).** Checklist: ruangan + 1 meja + monitor terlihat; seluruh ruangan masuk POV awal; resize jendela → kanvas ikut, tidak pecah; buka-tutup (StrictMode) → console bersih, tidak ada kanvas ganda.

- [ ] **Step 10: `npm test` PASS, `npm run build` PASS, lalu commit.**
Run: `git add -A && git commit -m "feat: kantor 3D POV dengan meja dari data agen"`

- [ ] **Step 11: Gerbang M1.** Jelaskan: scene-graph, mesh & material, peran camera, render loop. Tantangan tanpa AI: ubah `desk.x` Orchestrator dari `0` ke `1.5`, lihat meja pindah di browser, lalu kembalikan. Commit: `git add -A && git commit -m "gate: M1"`.

---

## Task 3: Presentasi status + validasi graf (M2, logika murni TDD)

**Files:**
- Create: `src/domain/statusPresentation.ts`, `src/domain/statusPresentation.test.ts`, `src/domain/validate.ts`, `src/domain/validate.test.ts`, `src/data/data.test.ts`

**Interfaces:**
- Consumes: tipe Task 2
- Produces:
  - `src/domain/statusPresentation.ts`: `export interface StatusDisplay { label: string; symbol: string; color: string }`; `export const STATUS_ORDER: AgentStatus[]` = `['off','ready','working','done','error','waiting_approval']`; `export function getStatusDisplay(status: AgentStatus): StatusDisplay` — nilai persis Global Constraints.
  - `src/domain/validate.ts`: `export function validateAgents(agents: Agent[]): string[]` (array kosong = valid). Pesan error persis: `id agen ganda: ${id}`, `agen ${agent.id}: graf kosong`, `agen ${agent.id}: id node ganda: ${node.id}`, `agen ${agent.id}: edge ${edge.from}→${edge.to} menunjuk node tak dikenal`.

- [ ] **Step 1: Tulis tes gagal `src/domain/statusPresentation.test.ts`.**

```ts
import { describe, expect, it } from 'vitest'
import { STATUS_ORDER, getStatusDisplay } from './statusPresentation'

describe('statusPresentation', () => {
  it('setiap status punya label, simbol, dan warna yang berbeda', () => {
    const displays = STATUS_ORDER.map(getStatusDisplay)
    expect(STATUS_ORDER).toHaveLength(6)
    expect(new Set(displays.map(d => d.label)).size).toBe(6)
    expect(new Set(displays.map(d => d.symbol)).size).toBe(6)
    expect(new Set(displays.map(d => d.color)).size).toBe(6)
  })
  it('waiting_approval berlabel Menunggu approval', () => {
    expect(getStatusDisplay('waiting_approval')).toEqual({ label: 'Menunggu approval', symbol: '⏸', color: '#7c3aed' })
  })
})
```

- [ ] **Step 2: Tulis tes gagal `src/domain/validate.test.ts`.**

```ts
import { describe, expect, it } from 'vitest'
import type { Agent } from './types'
import { validateAgents } from './validate'

function makeAgent(id: string): Agent {
  return {
    id, name: id, role: 'r', summary: 's', desk: { x: 0, z: 0 },
    graph: { nodes: [{ id: 'n1', label: 'N1', kind: 'process', detail: 'd', column: 0 }], edges: [] },
  }
}

describe('validateAgents', () => {
  it('menerima agen yang valid', () => {
    expect(validateAgents([makeAgent('a')])).toEqual([])
  })
  it('melaporkan id agen ganda', () => {
    expect(validateAgents([makeAgent('a'), makeAgent('a')])).toEqual(['id agen ganda: a'])
  })
  it('melaporkan graf kosong dan node ganda', () => {
    const kosong = makeAgent('a'); kosong.graph.nodes = []
    expect(validateAgents([kosong])).toEqual(['agen a: graf kosong'])
    const ganda = makeAgent('b'); ganda.graph.nodes.push({ ...ganda.graph.nodes[0] })
    expect(validateAgents([ganda])).toEqual(['agen b: id node ganda: n1'])
  })
  it('melaporkan edge yang menunjuk node tak dikenal', () => {
    const a = makeAgent('a'); a.graph.edges.push({ from: 'n1', to: 'hilang' })
    expect(validateAgents([a])).toEqual(['agen a: edge n1→hilang menunjuk node tak dikenal'])
  })
})
```

- [ ] **Step 3: Tulis tes data `src/data/data.test.ts`.**

```ts
import { describe, expect, it } from 'vitest'
import { AGENTS } from './agents'
import { validateAgents } from '../domain/validate'

describe('data agen', () => {
  it('AGENTS valid', () => {
    expect(validateAgents(AGENTS)).toEqual([])
  })
  it('ada agen orchestrator', () => {
    expect(AGENTS.some(a => a.id === 'orchestrator')).toBe(true)
  })
})
```

- [ ] **Step 4: Jalankan `npm test` — Expected: FAIL** (modul belum ada).

- [ ] **Step 5: Implementasi `statusPresentation.ts` dan `validate.ts`** sampai tes di Step 1–3 lulus.

- [ ] **Step 6: Run `npm test` → PASS semua; commit.**
Run: `git add -A && git commit -m "feat: presentasi status dan validasi data agen"`

---

## Task 4: Monitor menggambar status dari data (M2)

**Files:**
- Create: `src/office3d/monitorTexture.ts`, `src/office3d/monitorTexture.test.ts`
- Modify: `src/office3d/OfficeScene.ts`, `src/ui/OfficeCanvas.tsx`, `src/App.tsx`, `src/styles.css`

**Interfaces:**
- Consumes: `getStatusDisplay` (Task 3), `OfficeScene` (Task 2)
- Produces:
  - `monitorTexture.ts`: `export const MONITOR_WIDTH = 256`; `export const MONITOR_HEIGHT = 192`; `export function createMonitorCanvas(): HTMLCanvasElement`; `export function drawMonitor(canvas: HTMLCanvasElement, state: AgentState): void`.
  - `OfficeScene`: tambah `update(states: Record<string, AgentState>): void`.
  - `OfficeCanvas`: `export function OfficeCanvas(props: { agents: Agent[]; states: Record<string, AgentState> }): ReactElement`.

- [ ] **Step 1: Tulis tes gagal `src/office3d/monitorTexture.test.ts`.**

```ts
// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest'
import { createMonitorCanvas, drawMonitor } from './monitorTexture'
import { getStatusDisplay } from '../domain/statusPresentation'

describe('drawMonitor', () => {
  it('menggambar warna, simbol, dan label status ke kanvas', () => {
    const canvas = createMonitorCanvas()
    const ctx = { fillRect: vi.fn(), fillText: vi.fn(), fillStyle: '', font: '', textAlign: '', textBaseline: '' }
    vi.spyOn(canvas, 'getContext').mockReturnValue(ctx as unknown as CanvasRenderingContext2D)
    drawMonitor(canvas, { status: 'error', activeNodeIds: [] })
    const d = getStatusDisplay('error')
    expect(canvas.width).toBe(256)
    expect(canvas.height).toBe(192)
    expect(ctx.fillRect).toHaveBeenCalledWith(0, 0, 256, 192)
    expect(ctx.fillText).toHaveBeenCalledWith(d.symbol, 128, 78)
    expect(ctx.fillText).toHaveBeenCalledWith(d.label, 128, 164)
    expect(ctx.fillStyle).toBe('#ffffff')
  })
})
```

- [ ] **Step 2: Run `npm test` — Expected: FAIL** (modul belum ada).

- [ ] **Step 3: Implementasi `monitorTexture.ts`.**
  - `createMonitorCanvas()`: `document.createElement('canvas')`, width 256, height 192.
  - `drawMonitor(canvas, state)`: `ctx = canvas.getContext('2d')`; jika null → return; `d = getStatusDisplay(state.status)`; isi penuh `d.color`; teks putih: simbol `bold 72px sans-serif` di `(w/2, h/2 - 18)` dengan `textAlign='center'`, `textBaseline='middle'`; label `bold 22px sans-serif` di `(w/2, h-28)` dengan baseline `'middle'`.
  - Catatan: status `working` cukup ikon statis `◌` (tanpa animasi) di Fase 1.

- [ ] **Step 4: Run `npm test` → tes `monitorTexture` PASS.**

- [ ] **Step 5: Sambungkan ke `OfficeScene`.** Ganti layar gelap tiap agen menjadi monitor bertekstur: `canvas = createMonitorCanvas()`, `texture = new THREE.CanvasTexture(canvas)`, `texture.colorSpace = THREE.SRGBColorSpace`; layar pakai `MeshBasicMaterial({ map: texture })`; simpan `monitors: { agentId: string; canvas: HTMLCanvasElement; texture: THREE.CanvasTexture; mesh: THREE.Mesh }[]` (tetap set `mesh.userData.agentId`). `update(states)`: untuk tiap monitor, jika `states[agentId]` ada → `drawMonitor(canvas, state)` + `texture.needsUpdate = true`.

- [ ] **Step 6: `OfficeCanvas`** — tambah `useRef<OfficeScene | null>`; effect mount membuat scene lalu memanggil `scene.update(states)`; effect kedua `[states]` memanggil `sceneRef.current?.update(states)`.

- [ ] **Step 7: `App.tsx` (versi debug M2).** `const [states, setStates] = useState<Record<string, AgentState>>(() => Object.fromEntries(AGENTS.map(a => [a.id, { status: 'off', activeNodeIds: [] }])))` — perbarui salah satu agen lewat `setStates(prev => ({ ...prev, orchestrator: { status, activeNodeIds: [] } }))`. Render `OfficeCanvas` + baris tombol debug: untuk tiap status di `STATUS_ORDER`, `<button aria-pressed={...} onClick={() => setStatus(status)}>Status: {label}</button>` (tombol ini akan dihapus di Task 10).

- [ ] **Step 8: Verifikasi manual.** `npm run dev`: klik tiap tombol debug → layar monitor berubah warna + simbol + label sesuai legenda; dari POV awal status terbaca; console bersih.

- [ ] **Step 9: `npm test` PASS, `npm run build` PASS, commit.**
Run: `git add -A && git commit -m "feat: monitor menampilkan status dari data"`

---

## Task 5: Legenda status + panel debug + gerbang M2

**Files:**
- Create: `src/ui/StatusLegend.tsx`, `src/ui/StatusLegend.test.tsx`
- Modify: `src/App.tsx`, `src/App.test.tsx`, `src/styles.css`

**Interfaces:**
- Consumes: `STATUS_ORDER`, `getStatusDisplay`
- Produces: `export function StatusLegend(): ReactElement`

- [ ] **Step 1: Tulis tes gagal `src/ui/StatusLegend.test.tsx`.**

```tsx
// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { STATUS_ORDER, getStatusDisplay } from '../domain/statusPresentation'
import { StatusLegend } from './StatusLegend'

afterEach(cleanup)

describe('StatusLegend', () => {
  it('menampilkan semua status dengan labelnya', () => {
    const { container } = render(<StatusLegend />)
    for (const status of STATUS_ORDER) {
      expect(screen.getByText(getStatusDisplay(status).label)).toBeTruthy()
      expect(container.querySelector(`[data-status="${status}"]`)).toBeTruthy()
    }
  })
})
```

- [ ] **Step 2: Perbarui `src/App.test.tsx`** — tambah tes debug: render `<App />` (dengan mock `OfficeScene` dari Task 2), klik `Status: Error` → tombol itu `aria-pressed="true"`; klik `Status: Mati` → `aria-pressed="true"`.

- [ ] **Step 3: Run `npm test` — Expected: FAIL.**

- [ ] **Step 4: Implementasi `StatusLegend.tsx`.** `<ul className="status-legend" aria-label="Legenda status">`; tiap status → `<li key={status} data-status={status}>` berisi swatch `style={{ background: d.color }}` dengan simbol `d.symbol` (aria-hidden) + label `d.label`.

- [ ] **Step 5: Rapikan `App.tsx`**: `OfficeCanvas` + `StatusLegend` + panel debug (legend & tombol status). CSS secukupnya agar HUD terbaca di atas kanvas (panel kiri-atas, legenda kanan-atas atau bawah, dsb.).

- [ ] **Step 6: Run `npm test` → PASS; verifikasi manual semua 6 status + legenda cocok; commit.**
Run: `git add -A && git commit -m "feat: legenda status dan panel debug M2"`

- [ ] **Step 7: Gerbang M2.** Jelaskan: aliran data satu arah (data → state React → props → monitor), apa itu `CanvasTexture`, beda props vs state. Tantangan tanpa AI: tambahkan agen kedua **sementara** di `src/data/agents.ts` (`id: 'agen-uji'`, `desk: { x: 2.6, z: 0 }`, graf 1 node valid) → jalankan `npm test` & browser → meja + monitor baru muncul tanpa mengubah kode 3D/UI → hapus lagi. Commit: `git add -A && git commit -m "gate: M2"`.

---

## Task 6: Klik monitor (raycast) + sorot pilihan (M3)

**Files:**
- Modify: `src/office3d/OfficeScene.ts`, `src/ui/OfficeCanvas.tsx`, `src/App.tsx`, `src/styles.css`

**Interfaces:**
- Consumes: Task 4
- Produces:
  - `OfficeSceneOptions = { container: HTMLElement; agents: Agent[]; onSelectAgent?: (id: string | null) => void }`; `OfficeScene` tambah `selectAgent(id: string | null): void`.
  - `OfficeCanvasProps = { agents: Agent[]; states: Record<string, AgentState>; selectedAgentId: string | null; onSelectAgent: (id: string | null) => void }`.

- [ ] **Step 1: Implementasi klik di `OfficeScene`.**
  - `renderer.domElement.addEventListener('pointerdown', handler)`; listener dibuang di `dispose()`.
  - Handler: hitung NDC dari `getBoundingClientRect()`: `x = ((clientX - left) / width) * 2 - 1`, `y = -((clientY - top) / height) * 2 + 1`; `raycaster.setFromCamera(new THREE.Vector2(x, y), camera)`; `raycaster.intersectObjects(monitors.map(m => m.mesh), false)`; ada hit → `options.onSelectAgent?.(hit.object.userData.agentId as string)`, tidak ada → `options.onSelectAgent?.(null)`. Set `mesh.userData.agentId = agent.id` saat membuat monitor.
  - `selectAgent(id)`: satu mesh cincin sorot `RingGeometry` (mis. radius 1.3–1.6, warna `#facc15`, rebah di lantai `rotation.x = -Math.PI/2`, `y = 0.02`), awalnya `visible = false`; jika `id` ada → pindahkan ke `(desk.x, 0.02, desk.z)` dan `visible = true`; `null` → `false`.

- [ ] **Step 2: `OfficeCanvas`** — tambah prop `selectedAgentId` & `onSelectAgent`; gunakan ref callback agar handler scene selalu memanggil prop terbaru (`onSelectRef.current = onSelectAgent`); effect `[selectedAgentId]` memanggil `scene.selectAgent(selectedAgentId)`; setelah scene dibuat panggil `scene.update(states)` dan `scene.selectAgent(selectedAgentId)`.

- [ ] **Step 3: `App.tsx`** — `const [selectedAgentId, setSelectedAgentId] = useState<string | null>(null)`; render teks `Terpilih: {nama atau '—'}` sementara (diganti pop up di Task 8), teruskan props ke `OfficeCanvas`.

- [ ] **Step 4: Verifikasi manual.** Klik monitor → teks `Terpilih: Orchestrator` + cincin muncul; klik lantai → `Terpilih: —`, cincin hilang; klik ulang monitor → muncul lagi; resize masih benar; console bersih.

- [ ] **Step 5: `npm test` PASS (tes lama tetap lulus), commit.**
Run: `git add -A && git commit -m "feat: raycast klik monitor dan sorot agen terpilih"`

---

## Task 7: Layout graf + `WorkflowMesh` SVG (M3)

**Files:**
- Create: `src/domain/graphLayout.ts`, `src/domain/graphLayout.test.ts`, `src/ui/WorkflowMesh.tsx`, `src/ui/WorkflowMesh.test.tsx`

**Interfaces:**
- Consumes: `WorkflowGraph`, `GraphNode`, `GraphEdge` (Task 2)
- Produces:
  - `graphLayout.ts`: `PositionedNode extends GraphNode { x: number; y: number }`; `LaidOutEdge extends GraphEdge { x1: number; y1: number; x2: number; y2: number }`; `LayoutResult = { nodes: PositionedNode[]; edges: LaidOutEdge[]; width: number; height: number }`; `export function layoutGraph(graph: WorkflowGraph, options?: { columnWidth?: number; rowHeight?: number }): LayoutResult` (default `columnWidth = 180`, `rowHeight = 64`).
  - `WorkflowMesh`: `export function WorkflowMesh(props: { graph: WorkflowGraph; activeNodeIds: string[] }): ReactElement`.

- [ ] **Step 1: Tulis tes gagal `src/domain/graphLayout.test.ts`.**

```ts
import { describe, expect, it } from 'vitest'
import type { WorkflowGraph } from './types'
import { layoutGraph } from './graphLayout'

const graph: WorkflowGraph = {
  nodes: [
    { id: 'a', label: 'A', kind: 'software', detail: '', column: 0 },
    { id: 'b', label: 'B', kind: 'process', detail: '', column: 0 },
    { id: 'c', label: 'C', kind: 'artifact', detail: '', column: 1 },
  ],
  edges: [{ from: 'a', to: 'c', label: 'kirim' }, { from: 'c', to: 'hilang' }],
}

describe('layoutGraph', () => {
  it('menempatkan node per kolom, simetris vertikal', () => {
    const r = layoutGraph(graph)
    expect(r.width).toBe(360)
    expect(r.height).toBe(128)
    const byId = Object.fromEntries(r.nodes.map(n => [n.id, n]))
    expect(byId.a).toMatchObject({ x: 90, y: 32 })
    expect(byId.b).toMatchObject({ x: 90, y: 96 })
    expect(byId.c).toMatchObject({ x: 270, y: 64 })
  })
  it('meneruskan koordinat node ke edge dan melewati edge yang node-nya tak ada', () => {
    const r = layoutGraph(graph)
    expect(r.edges).toEqual([{ from: 'a', to: 'c', label: 'kirim', x1: 90, y1: 32, x2: 270, y2: 64 }])
  })
})
```

- [ ] **Step 2: Run `npm test` — Expected: FAIL.**

- [ ] **Step 3: Implementasi `layoutGraph`.** Aturan: `maxCol = max(column)`, `maxRows = max jumlah node per kolom`, `height = maxRows * rowHeight`, `width = (maxCol + 1) * columnWidth`, `x = column * columnWidth + columnWidth / 2`, untuk node ke-`i` dari `n` node di kolomnya: `y = height / 2 + (i - (n - 1) / 2) * rowHeight`. Edge: ambil koordinat `from`/`to`; jika salah satu tidak ada → lewati.

- [ ] **Step 4: Run `npm test` → tes layout PASS.**

- [ ] **Step 5: Tulis tes gagal `src/ui/WorkflowMesh.test.tsx`.**

```tsx
// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import type { WorkflowGraph } from '../domain/types'
import { WorkflowMesh } from './WorkflowMesh'

afterEach(cleanup)

const graph: WorkflowGraph = {
  nodes: [
    { id: 'n1', label: 'Terima permintaan', kind: 'process', detail: 'detail n1', column: 0 },
    { id: 'n2', label: 'PRD', kind: 'artifact', detail: 'detail n2', column: 1 },
  ],
  edges: [{ from: 'n1', to: 'n2', label: 'hasil' }],
}

describe('WorkflowMesh', () => {
  it('menggambar node, edge, dan menandai node aktif', () => {
    const { container } = render(<WorkflowMesh graph={graph} activeNodeIds={['n1']} />)
    expect(screen.getByText('Terima permintaan')).toBeTruthy()
    expect(screen.getByText('PRD')).toBeTruthy()
    expect(container.querySelector('[data-edge="n1->n2"]')).toBeTruthy()
    expect(container.querySelector('[data-node-id="n1"]')?.getAttribute('data-active')).toBe('true')
    expect(container.querySelector('[data-node-id="n2"]')?.getAttribute('data-active')).toBe('false')
    expect(container.querySelector('[data-node-id="n1"] title')?.textContent).toBe('detail n1')
  })
})
```

- [ ] **Step 6: Implementasi `WorkflowMesh.tsx`.**
  - `const layout = layoutGraph(graph)`; `<svg className="workflow-mesh" viewBox={\`0 0 ${layout.width} ${layout.height}\`} role="img" aria-label="Mesh alur kerja agen">`.
  - Edge: `<g className="mesh-edge" data-edge={\`${e.from}->${e.to}\`} key=...>` berisi `<line x1..y2.. />` + label `<text>` di titik tengah bila ada.
  - Node: `<g key={n.id} data-node-id={n.id} data-kind={n.kind} data-active={aktif ? 'true' : 'false'} className={\`mesh-node mesh-node--${n.kind}\`}>` berisi `<rect x={n.x-70} y={n.y-20} width={140} height={40} rx={8} />`, `<text x={n.x} y={n.y} textAnchor="middle" dominantBaseline="central">{n.label}</text>`, `<title>{n.detail}</title>`.
  - Edges dirender sebelum nodes. CSS (di `styles.css`): warna rect per `data-kind`/kelas, `.mesh-node[data-active="true"] rect` tebal & sorot (`#facc15`), teks kecil untuk edge.

- [ ] **Step 7: Run `npm test` → PASS; commit.**
Run: `git add -A && git commit -m "feat: layout graf dan komponen SVG WorkflowMesh"`

---

## Task 8: `AgentPopup` + wiring pop up di App + gerbang M3

**Files:**
- Create: `src/ui/AgentPopup.tsx`, `src/ui/AgentPopup.test.tsx`
- Modify: `src/App.tsx`, `src/App.test.tsx`, `src/styles.css`

**Interfaces:**
- Consumes: `WorkflowMesh` (Task 7), `getStatusDisplay` (Task 3), `OfficeCanvas` (Task 6)
- Produces: `export function AgentPopup(props: { agent: Agent; state: AgentState; onClose: () => void }): ReactElement`

- [ ] **Step 1: Tulis tes gagal `src/ui/AgentPopup.test.tsx`.**

```tsx
// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AGENTS } from '../data/agents'
import { AgentPopup } from './AgentPopup'

afterEach(cleanup)

const agent = AGENTS[0]

describe('AgentPopup', () => {
  it('menampilkan identitas, status, catatan, mesh, dan tombol Tutup', () => {
    const onClose = vi.fn()
    render(<AgentPopup agent={agent} state={{ status: 'working', activeNodeIds: ['pr-prd'], note: 'Menyusun PRD...' }} onClose={onClose} />)
    const dialog = screen.getByRole('dialog', { name: 'Detail Orchestrator' })
    expect(dialog).toBeTruthy()
    expect(screen.getByText('Koordinator tugas')).toBeTruthy()
    expect(screen.getByTestId('status-badge').textContent).toContain('Memuat')
    expect(screen.getByText('Menyusun PRD...')).toBeTruthy()
    expect(screen.getByText('Susun PRD')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Tutup' }))
    expect(onClose).toHaveBeenCalledTimes(1)
  })
  it('menyorot node aktif di mesh', () => {
    const { container } = render(<AgentPopup agent={agent} state={{ status: 'working', activeNodeIds: ['pr-prd'] }} onClose={() => {}} />)
    expect(container.querySelector('[data-node-id="pr-prd"]')?.getAttribute('data-active')).toBe('true')
  })
})
```

- [ ] **Step 2: Run `npm test` — Expected: FAIL.**

- [ ] **Step 3: Implementasi `AgentPopup.tsx`.** `<aside role="dialog" aria-label={\`Detail ${agent.name}\`} className="agent-popup">`; `<h2>{agent.name}</h2>` + `<p>{agent.role}</p>`; badge `<span data-testid="status-badge">{d.symbol} {d.label}</span>` berwarna `d.color`; `<p>{agent.summary}</p>`; jika `state.note` → `<p className="agent-popup__note">{state.note}</p>`; `<WorkflowMesh graph={agent.graph} activeNodeIds={state.activeNodeIds} />`; `<button type="button" onClick={onClose}>Tutup</button>`. CSS: panel samping gelap yang menimpa kanvas (mis. kanan, `position: fixed`, scroll internal).

- [ ] **Step 4: Perbarui `App.tsx`.** `selectedAgentId` → cari `agent` di `AGENTS` & `state` di `states`; ganti teks `Terpilih:` dengan `{agent && state && <AgentPopup agent={agent} state={state} onClose={() => setSelectedAgentId(null)} />}`; tambah effect keydown `Escape` → `setSelectedAgentId(null)` (listener dibuang saat unmount).

- [ ] **Step 5: Perbarui `App.test.tsx`.** Ganti mock `OfficeScene` dengan mock `OfficeCanvas`:

```tsx
vi.mock('./ui/OfficeCanvas', () => ({
  OfficeCanvas: (props: { onSelectAgent: (id: string | null) => void }) => (
    <button onClick={() => props.onSelectAgent('orchestrator')}>pilih-monitor</button>
  ),
}))
```
Tes: (a) klik `pilih-monitor` → dialog `Detail Orchestrator` muncul, badge berisi `Mati`; (b) `fireEvent.keyDown(window, { key: 'Escape' })` → dialog hilang; (c) klik `pilih-monitor`, klik tombol `Status: Error` → badge berisi `Error`, klik `Tutup` → dialog hilang; (d) legenda tetap tampil. (Pertahankan tes M2 yang masih relevan.)

- [ ] **Step 6: Run `npm test` PASS; verifikasi manual M3 di browser.** Klik monitor → pop up muncul berisi 11 node + 12 edge; klik monitor lain/kosong sesudah menutup → perilaku benar; `Tutup` & `Esc` menutup; hover node menampilkan `detail`; resize tetap benar.

- [ ] **Step 7: Commit.**
Run: `git add -A && git commit -m "feat: pop up detail agen dengan mesh alur kerja"`

- [ ] **Step 8: Gerbang M3.** Jelaskan: raycast & NDC, bagaimana state React terhubung ke Three.js, kenapa layout graf dipisah dari komponen. Tantangan tanpa AI: ubah satu label edge/node di `src/data/agents.ts`, lihat perubahannya di pop up, lalu commit: `git add -A && git commit -m "gate: M3"`.

---

## Task 9: `SimulationSource` + validasi skenario (M4, TDD)

**Files:**
- Create: `docs/belajar/M4-simulasi-kontrak.md`, `src/simulation/SimulationSource.ts`, `src/simulation/SimulationSource.test.ts`, `src/data/scenario.ts`
- Modify: `src/domain/validate.ts`, `src/domain/validate.test.ts`, `src/data/data.test.ts`

**Interfaces:**
- Consumes: `Agent`, `ScenarioStep`, `AgentChange`, `AgentState`, `OfficeSnapshot`, `OfficeSource`, `SimulationControls` (Task 2)
- Produces:
  - `validateScenario(steps: ScenarioStep[], agents: Agent[]): string[]` di `src/domain/validate.ts`. Pesan error persis: `skenario kosong`, `id langkah ganda: ${id}`, `langkah ${id}: durationMs harus > 0`, `langkah ${id}: durationMs harus 0 untuk langkah approval`, `langkah ${id}: agen tak dikenal: ${agentId}`, `langkah ${id}: node tak dikenal: ${nodeId} (agen ${agentId})`.
  - `export class SimulationSource implements OfficeSource, SimulationControls` di `src/simulation/SimulationSource.ts`, dengan `constructor(agents: Agent[], steps: ScenarioStep[])`, `getSnapshot()`, `subscribe(listener)`, `play()`, `pause()`, `reset()`, `approve()`, `dispose()`.
  - `export const SCENARIO: ScenarioStep[]` di `src/data/scenario.ts`.

- [ ] **Step 1: Tutor menulis `docs/belajar/M4-simulasi-kontrak.md` dan menjelaskan** — snapshot stabil, subscribe, `useSyncExternalStore`, state machine fase, timer & sisa waktu, dependency inversion (`OfficeSource`), cara `LiveAgentSource` nanti masuk.

- [ ] **Step 2: Tulis tes gagal validasi skenario** (tambahkan ke `validate.test.ts`):

```ts
import { validateScenario } from './validate'
import type { ScenarioStep } from './types'

describe('validateScenario', () => {
  const agent = makeAgent('a')
  const ok: ScenarioStep[] = [
    { id: 's1', title: 'Satu', durationMs: 100, changes: [{ agentId: 'a', status: 'working', activeNodeIds: ['n1'] }] },
    { id: 's2', title: 'Dua', durationMs: 0, waitForApproval: true, changes: [{ agentId: 'a', status: 'waiting_approval', activeNodeIds: ['n1'] }] },
  ]
  it('menerima skenario valid', () => expect(validateScenario(ok, [agent])).toEqual([]))
  it('menolak skenario kosong', () => expect(validateScenario([], [agent])).toEqual(['skenario kosong']))
  it('menolak aturan durasi', () => {
    const salah = [{ ...ok[0], durationMs: 0 }, { ...ok[1], durationMs: 5 }]
    expect(validateScenario(salah, [agent])).toEqual(['langkah s1: durationMs harus > 0', 'langkah s2: durationMs harus 0 untuk langkah approval'])
  })
  it('menolak agen dan node tak dikenal', () => {
    const salah: ScenarioStep[] = [{ id: 's1', title: 'Satu', durationMs: 100, changes: [{ agentId: 'x', status: 'working', activeNodeIds: [] }, { agentId: 'a', status: 'working', activeNodeIds: ['hilang'] }] }]
    expect(validateScenario(salah, [agent])).toEqual(['langkah s1: agen tak dikenal: x', 'langkah s1: node tak dikenal: hilang (agen a)'])
  })
})
```

- [ ] **Step 3: Tulis tes gagal `SimulationSource.test.ts`.**

```ts
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Agent, ScenarioStep } from '../domain/types'
import { SimulationSource } from './SimulationSource'

function makeAgent(id: string): Agent {
  return {
    id, name: id, role: 'r', summary: 's', desk: { x: 0, z: 0 },
    graph: { nodes: [{ id: 'n1', label: 'N1', kind: 'process', detail: 'd', column: 0 }], edges: [] },
  }
}
const agents = [makeAgent('orchestrator')]
const steps: ScenarioStep[] = [
  { id: 'a', title: 'Langkah A', durationMs: 1000, changes: [{ agentId: 'orchestrator', status: 'working', activeNodeIds: ['n1'], note: 'sedang A' }] },
  { id: 'b', title: 'Langkah B', durationMs: 0, waitForApproval: true, changes: [{ agentId: 'orchestrator', status: 'waiting_approval', activeNodeIds: ['n1'] }] },
  { id: 'c', title: 'Langkah C', durationMs: 500, changes: [{ agentId: 'orchestrator', status: 'done', activeNodeIds: ['n1'], note: 'selesai' }] },
]

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

describe('SimulationSource', () => {
  it('mulai idle: semua agen off, snapshot stabil', () => {
    const s = new SimulationSource(agents, steps)
    const snap = s.getSnapshot()
    expect(snap).toMatchObject({ phase: 'idle', stepTitle: null })
    expect(snap.agents.orchestrator).toEqual({ status: 'off', activeNodeIds: [] })
    expect(s.getSnapshot()).toBe(snap)
  })

  it('play menjalankan langkah, berhenti di waitForApproval, approve melanjutkan sampai finished', () => {
    const s = new SimulationSource(agents, steps)
    s.play()
    expect(s.getSnapshot()).toMatchObject({ phase: 'running', stepTitle: 'Langkah A' })
    expect(s.getSnapshot().agents.orchestrator).toEqual({ status: 'working', activeNodeIds: ['n1'], note: 'sedang A' })
    vi.advanceTimersByTime(1000)
    expect(s.getSnapshot()).toMatchObject({ phase: 'waiting_approval', stepTitle: 'Langkah B' })
    expect(s.getSnapshot().agents.orchestrator).toEqual({ status: 'waiting_approval', activeNodeIds: ['n1'] })
    vi.advanceTimersByTime(10_000)
    expect(s.getSnapshot().stepTitle).toBe('Langkah B')
    s.approve()
    expect(s.getSnapshot()).toMatchObject({ phase: 'running', stepTitle: 'Langkah C' })
    vi.advanceTimersByTime(500)
    expect(s.getSnapshot()).toMatchObject({ phase: 'finished', stepTitle: 'Langkah C' })
    expect(s.getSnapshot().agents.orchestrator.status).toBe('done')
  })

  it('pause mempertahankan sisa waktu langkah', () => {
    const s = new SimulationSource(agents, steps)
    s.play(); vi.advanceTimersByTime(400); s.pause()
    expect(s.getSnapshot().phase).toBe('paused')
    vi.advanceTimersByTime(5000)
    expect(s.getSnapshot().stepTitle).toBe('Langkah A')
    s.play(); vi.advanceTimersByTime(599)
    expect(s.getSnapshot().stepTitle).toBe('Langkah A')
    vi.advanceTimersByTime(1)
    expect(s.getSnapshot()).toMatchObject({ phase: 'waiting_approval', stepTitle: 'Langkah B' })
  })

  it('perintah yang tidak berlaku adalah no-op (tanpa timer ganda)', () => {
    const s = new SimulationSource(agents, steps)
    s.pause(); s.approve()
    expect(s.getSnapshot().phase).toBe('idle')
    s.play(); s.play(); s.approve()
    expect(s.getSnapshot().phase).toBe('running')
    vi.advanceTimersByTime(1000)
    expect(s.getSnapshot()).toMatchObject({ phase: 'waiting_approval', stepTitle: 'Langkah B' })
    s.play(); s.pause(); vi.advanceTimersByTime(2000)
    expect(s.getSnapshot()).toMatchObject({ phase: 'waiting_approval', stepTitle: 'Langkah B' })
  })

  it('reset kapan pun menghentikan timer dan mengembalikan semua ke awal', () => {
    const s = new SimulationSource(agents, steps)
    s.play(); vi.advanceTimersByTime(1000); s.reset()
    const snap = s.getSnapshot()
    expect(snap).toMatchObject({ phase: 'idle', stepTitle: null })
    expect(snap.agents.orchestrator).toEqual({ status: 'off', activeNodeIds: [] })
    vi.advanceTimersByTime(5000)
    expect(s.getSnapshot()).toBe(snap)
  })

  it('play saat finished mengulang dari langkah pertama', () => {
    const s = new SimulationSource(agents, steps)
    s.play(); vi.advanceTimersByTime(1000); s.approve(); vi.advanceTimersByTime(500)
    expect(s.getSnapshot().phase).toBe('finished')
    s.play()
    expect(s.getSnapshot()).toMatchObject({ phase: 'running', stepTitle: 'Langkah A' })
  })

  it('subscribe memberi tahu perubahan dan berhenti setelah unsubscribe', () => {
    const s = new SimulationSource(agents, steps)
    const listener = vi.fn()
    const unsub = s.subscribe(listener)
    s.play(); expect(listener).toHaveBeenCalledTimes(1)
    s.pause(); expect(listener).toHaveBeenCalledTimes(2)
    unsub(); s.play(); expect(listener).toHaveBeenCalledTimes(2)
  })
})
```

- [ ] **Step 4: Run `npm test` — Expected: FAIL.**

- [ ] **Step 5: Implementasi `SimulationSource`.** Perilaku persis:
  - State awal: `{ agents: semua { status: 'off', activeNodeIds: [] }, stepTitle: null, phase: 'idle' }`.
  - `play()`: `running`/`waiting_approval` → no-op; `paused` → fase `running`, jadwalkan timer dengan sisa waktu; `idle`/`finished` → mulai dari langkah 0.
  - Masuk langkah ke-`i`: jika `i >= steps.length` → fase `finished` (judul & status terakhir dipertahankan). Terapkan semua `changes` (ganti state agen dengan `{ status, activeNodeIds: [...], ...(note !== undefined ? { note } : {}) }`); `stepTitle = title`; fase `waiting_approval` bila `waitForApproval`, selain itu `running` + timer `durationMs`. Snapshot baru dibuat setiap perubahan, lalu listener dipanggil.
  - `approve()`: hanya saat `waiting_approval` → langsung masuk langkah berikutnya (`i + 1`).
  - `pause()`: hanya saat `running` → clear timer, simpan sisa `remainingMs -= Date.now() - timerStartedAt`, fase `paused`; tidak berlaku di fase lain.
  - `reset()`: clear timer, kembali ke state awal, umumkan.
  - `dispose()`: clear timer, kosongkan listener.
  - Snapshot selalu objek baru saat berubah; `getSnapshot()` mengembalikan referensi yang sama di antara perubahan.

- [ ] **Step 6: Run `npm test` → PASS.**

- [ ] **Step 7: Tulis `src/data/scenario.ts`** (pakai id node Orchestrator dari Task 2):

```ts
import type { ScenarioStep } from '../domain/types'

export const SCENARIO: ScenarioStep[] = [
  { id: 'terima', title: 'Menerima permintaan baru', durationMs: 8000,
    changes: [{ agentId: 'orchestrator', status: 'working', activeNodeIds: ['pr-terima'], note: 'Membaca permintaan masuk...' }] },
  { id: 'prd', title: 'Menyusun PRD', durationMs: 10000,
    changes: [{ agentId: 'orchestrator', status: 'working', activeNodeIds: ['sw-llm', 'pr-prd'], note: 'Menyusun PRD...' }] },
  { id: 'pecah', title: 'Memecah PRD menjadi daftar tugas', durationMs: 8000,
    changes: [{ agentId: 'orchestrator', status: 'working', activeNodeIds: ['pr-pecah', 'ar-tugas'], note: 'Memecah pekerjaan menjadi tiket...' }] },
  { id: 'approval', title: 'Menunggu approval manusia', durationMs: 0, waitForApproval: true,
    changes: [{ agentId: 'orchestrator', status: 'waiting_approval', activeNodeIds: ['pr-approval'], note: 'Menunggu persetujuanmu...' }] },
  { id: 'evaluasi', title: 'Memantau & mengevaluasi hasil', durationMs: 8000,
    changes: [{ agentId: 'orchestrator', status: 'working', activeNodeIds: ['pr-evaluasi'], note: 'Memeriksa hasil kerja...' }] },
  { id: 'selesai', title: 'Selesai — laporan ceklis siap', durationMs: 5000,
    changes: [{ agentId: 'orchestrator', status: 'done', activeNodeIds: ['ar-ceklis'], note: 'Semua tugas tervalidasi.' }] },
]
```

- [ ] **Step 8: Tambah tes data** di `data.test.ts`: `expect(validateScenario(SCENARIO, AGENTS)).toEqual([])`. Run `npm test` → PASS; commit.
Run: `git add -A && git commit -m "feat: SimulationSource, validasi skenario, data skenario Orchestrator"`

---

## Task 10: `useOfficeSnapshot` + `SimulationBar` + wiring App (M4)

**Files:**
- Create: `src/ui/useOfficeSnapshot.ts`, `src/ui/SimulationBar.tsx`, `src/ui/SimulationBar.test.tsx`
- Modify: `src/App.tsx`, `src/App.test.tsx`, `src/main.tsx`, `src/styles.css`

**Interfaces:**
- Consumes: `OfficeSource`, `SimulationControls`, `OfficeSnapshot`, `AgentPopup`, `StatusLegend`, `OfficeCanvas`, `SimulationSource`, `AGENTS`, `SCENARIO`
- Produces:
  - `export function useOfficeSnapshot(source: OfficeSource): OfficeSnapshot`
  - `export function SimulationBar(props: { snapshot: OfficeSnapshot; controls: SimulationControls }): ReactElement`
  - `export default function App({ source, controls }: { source: OfficeSource; controls?: SimulationControls }): ReactElement`

- [ ] **Step 1: Tulis tes gagal `src/ui/SimulationBar.test.tsx`.**

```tsx
// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { OfficeSnapshot } from '../domain/types'
import { SimulationBar } from './SimulationBar'

afterEach(() => { cleanup(); vi.clearAllMocks() })

function snap(partial: Partial<OfficeSnapshot>): OfficeSnapshot {
  return { agents: {}, stepTitle: null, phase: 'idle', ...partial }
}
const controls = { play: vi.fn(), pause: vi.fn(), reset: vi.fn(), approve: vi.fn() }

describe('SimulationBar', () => {
  it('idle: Mulai memanggil play, Reset nonaktif', () => {
    render(<SimulationBar snapshot={snap({ phase: 'idle' })} controls={controls} />)
    fireEvent.click(screen.getByRole('button', { name: 'Mulai' }))
    expect(controls.play).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('button', { name: 'Reset' }).hasAttribute('disabled')).toBe(true)
  })
  it('running: judul langkah tampil, Jeda memanggil pause, Reset aktif', () => {
    render(<SimulationBar snapshot={snap({ phase: 'running', stepTitle: 'Menyusun PRD' })} controls={controls} />)
    expect(screen.getByText('Menyusun PRD')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Jeda' }))
    expect(controls.pause).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('button', { name: 'Reset' }).hasAttribute('disabled')).toBe(false)
  })
  it('paused: Lanjut memanggil play', () => {
    render(<SimulationBar snapshot={snap({ phase: 'paused' })} controls={controls} />)
    fireEvent.click(screen.getByRole('button', { name: 'Lanjut' }))
    expect(controls.play).toHaveBeenCalledTimes(1)
  })
  it('waiting_approval: hanya Setujui yang tampil sebagai aksi utama', () => {
    render(<SimulationBar snapshot={snap({ phase: 'waiting_approval', stepTitle: 'Menunggu approval manusia' })} controls={controls} />)
    expect(screen.queryByRole('button', { name: /Mulai|Lanjut|Jeda/ })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Setujui' }))
    expect(controls.approve).toHaveBeenCalledTimes(1)
  })
  it('finished: tombol Mulai mengulang (play) dan teks langkah terakhir tetap tampil', () => {
    render(<SimulationBar snapshot={snap({ phase: 'finished', stepTitle: 'Selesai — laporan ceklis siap' })} controls={controls} />)
    expect(screen.getByText('Selesai — laporan ceklis siap')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Mulai' }))
    expect(controls.play).toHaveBeenCalledTimes(1)
  })
})
```

- [ ] **Step 2: Run `npm test` — Expected: FAIL.**

- [ ] **Step 3: Implementasi `useOfficeSnapshot.ts`.**

```ts
import { useCallback, useSyncExternalStore } from 'react'
import type { OfficeSnapshot, OfficeSource } from '../domain/types'

export function useOfficeSnapshot(source: OfficeSource): OfficeSnapshot {
  const subscribe = useCallback((listener: () => void) => source.subscribe(listener), [source])
  return useSyncExternalStore(subscribe, () => source.getSnapshot())
}
```

- [ ] **Step 4: Implementasi `SimulationBar.tsx`.**
  - `<section className="simulation-bar" aria-label="Kontrol simulasi">`; teks langkah: `snapshot.stepTitle ?? (snapshot.phase === 'finished' ? 'Selesai' : 'Siap dijalankan')`.
  - Aksi utama: `running` → tombol `Jeda` (`controls.pause()`); `paused` → `Lanjut` (`controls.play()`); `idle`/`finished` → `Mulai` (`controls.play()`); `waiting_approval` → tidak ada, ganti tombol `Setujui` (`controls.approve()`).
  - Tombol `Reset` selalu ada; `disabled` saat `phase === 'idle'`; memanggil `controls.reset()`.

- [ ] **Step 5: Run `npm test` → PASS.**

- [ ] **Step 6: Tulis ulang `App.tsx` (versi final).**

```tsx
interface AppProps { source: OfficeSource; controls?: SimulationControls }

export default function App({ source, controls }: AppProps) {
  const snapshot = useOfficeSnapshot(source)
  const [selectedAgentId, setSelectedAgentId] = useState<string | null>(null)
  // effect: window keydown Escape → setSelectedAgentId(null), bersihkan listener saat unmount
  const selectedAgent = selectedAgentId ? AGENTS.find(a => a.id === selectedAgentId) ?? null : null
  const selectedState = selectedAgent ? snapshot.agents[selectedAgent.id] : undefined
  return (
    <main className="app">
      <h1 className="app-title">Agent Office</h1>
      <OfficeCanvas agents={AGENTS} states={snapshot.agents} selectedAgentId={selectedAgentId} onSelectAgent={setSelectedAgentId} />
      <StatusLegend />
      {selectedAgent && selectedState && <AgentPopup agent={selectedAgent} state={selectedState} onClose={() => setSelectedAgentId(null)} />}
      {controls && <SimulationBar snapshot={snapshot} controls={controls} />}
    </main>
  )
}
```
Hapus tombol debug M2 dari `App.tsx`.

- [ ] **Step 7: `src/main.tsx`.**

```tsx
const source = new SimulationSource(AGENTS, SCENARIO)
createRoot(document.getElementById('root')!).render(
  <StrictMode><App source={source} controls={source} /></StrictMode>,
)
```

- [ ] **Step 8: Perbarui `App.test.tsx`** (pertahankan mock `OfficeCanvas` dari Task 8; tambah `afterEach(() => { cleanup(); source?.dispose(); vi.useRealTimers() })` dan pakai fake timers):

```tsx
// test baru (selain tes pop up M3 yang tetap relevan):
it('menampilkan bar simulasi hanya saat controls diberikan', () => {
  const { unmount } = render(<App source={source} controls={source} />)
  expect(screen.getByRole('button', { name: 'Mulai' })).toBeTruthy()
  unmount()
  const { container } = render(<App source={source} />)
  expect(container.querySelector('.simulation-bar')).toBeNull()
})
it('status di pop up mengikuti simulasi', () => {
  render(<App source={source} controls={source} />)
  fireEvent.click(screen.getByRole('button', { name: 'pilih-monitor' }))
  expect(screen.getByTestId('status-badge').textContent).toContain('Mati')
  fireEvent.click(screen.getByRole('button', { name: 'Mulai' }))
  expect(screen.getByText('Menerima permintaan baru')).toBeTruthy()
  expect(screen.getByTestId('status-badge').textContent).toContain('Memuat')
  expect(screen.getByTestId('status-badge').textContent).toContain('◌')
})
```
(`beforeEach`: `vi.useFakeTimers()` + `source = new SimulationSource(AGENTS, SCENARIO)`; `afterEach`: `cleanup()`, `source.dispose()`, `vi.useRealTimers()`. Hapus tes debug M2/M3 yang memakai tombol `Status: Error` karena panel debug sudah tidak ada; pertahankan tes pop up `pilih-monitor` → dialog muncul → `Escape` menutup, dan tes legenda.)

- [ ] **Step 9: Run `npm test` → PASS; `npm run build` → PASS; verifikasi manual penuh di browser.** Checklist: `Mulai` → status berganti mengikuti langkah & node aktif tersorot di mesh pop up; `Jeda`/`Lanjut` mempertahankan langkah; di langkah approval bar menampilkan `Setujui` & simulasi berhenti; klik `Setujui` → lanjut sampai `Selesai` (ceklis); `Reset` kapan pun → semua `Mati`; buka pop up saat status berubah → badge & node aktif ikut berubah; console bersih; resize & StrictMode tidak bocor.

- [ ] **Step 10: Commit.**
Run: `git add -A && git commit -m "feat: SimulationBar, hook snapshot, dan wiring App fase 1"`

---

## Task 11: README, catatan M4, verifikasi akhir & gerbang M4

**Files:**
- Create: `README.md` (dan pastikan `docs/belajar/M4-simulasi-kontrak.md` ada)
- Modify: —

**Interfaces:**
- Consumes: seluruh sistem Fase 1
- Produces: dokumentasi arsitektur + checklist verifikasi akhir

- [ ] **Step 1: Tulis `README.md`** berisi: ringkasan + tautan spec & rencana; prasyarat & perintah (`npm install`, `npm run dev`, `npm test`, `npm run build`); diagram lapisan (`domain` ← `data` → `SimulationSource` → `App`/`useOfficeSnapshot` → `OfficeCanvas`/`OfficeScene`, `StatusLegend`, `AgentPopup`/`WorkflowMesh`, `SimulationBar`); tabel status; **cara menambah agen** (tambah `Agent` di `src/data/agents.ts` dengan `desk` & graf → perluas `SCENARIO` → `npm test` memvalidasi; tanpa ubah UI/3D); **cara Fase 2** (`LiveAgentSource implements OfficeSource` → ganti konstruksi di `main.tsx`; tanpa `SimulationControls`, bar hilang); daftar catatan belajar M0–M4.

- [ ] **Step 2: Verifikasi akhir.**
  - `npm test` → semua suite PASS.
  - `npm run build` → PASS.
  - Browser checklist Review Focus #1–#5 (termasuk tambah agen kedua sementara? tidak perlu diulang bila gerbang M2 sudah; cukup cek final).
  - `git status` bersih setelah commit.

- [ ] **Step 3: Commit.**
Run: `git add -A && git commit -m "docs: README arsitektur Agent Office Fase 1"`

- [ ] **Step 4: Gerbang M4.** Jelaskan: kenapa UI tidak tahu soal `SimulationSource` & bagaimana `LiveAgentSource` masuk di Fase 2; bagaimana timer + `pause` menghitung sisa waktu; apa itu `useSyncExternalStore`. Tantangan tanpa AI: tambah satu langkah baru di `SCENARIO` (durasi wajar, perubahan pada agen `orchestrator`), jalankan simulasi, lalu commit: `git add -A && git commit -m "gate: M4"`.

- [ ] **Step 5: Opsional (bukan syarat Fase 1): deploy** ke hosting statis (Vite `dist/`) bila pemilik proyek mau.

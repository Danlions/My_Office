# M3 — Raycast, pop up React, dan diagram SVG mesh

## Inti yang perlu dipahami

- **Raycast (klik monitor di 3D).** Di `OfficeScene.handlePointerDown`:
  1. Ambil posisi pointer relatif terhadap kanvas, ubah ke koordinat NDC `(-1..1)`.
  2. `raycaster.setFromCamera(ndc, camera)` membuat sinar dari kamera menembus titik klik.
  3. `raycaster.intersectObjects(monitorMeshes, false)` mencari layar monitor yang terkena.
  4. `mesh.userData.agentId` menyimpan id agen di objek 3D → panggil `onSelectAgent(id | null)`.
  React (App) yang memegang `selectedAgentId`; scene hanya melaporkan niat, tidak menyimpan state UI.
- **Jembatan React ↔ 3D.** `OfficeCanvas` menyimpan `onSelectRef` agar callback terbaru
  selalu dipakai tanpa membuat ulang scene; `selectedAgentId` diteruskan lewat `scene.selectAgent`
  yang memindahkan cincin sorot kuning (`RingGeometry`) ke meja agen terpilih.
- **Pop up (`AgentPopup`).** `role="dialog"`, `aria-label="Detail <nama>"`, badge status
  (`data-testid="status-badge"`), ringkasan, catatan opsional (`state.note`), mesh, tombol
  `Tutup`. Tombol `Escape` di `App` juga menutup pop up. Pop up selalu membaca state
  terbaru dari `snapshot.agents[id]`, jadi badge & node aktif ikut berubah saat simulasi berjalan.
- **Layout graf (`graphLayout.ts`).** Fungsi murni tanpa React/DOM: node dikelompokkan per
  `column`, disusun vertikal simetris, lalu edge diberi koordinat `x1,y1,x2,y2`. Edge yang
  node-nya tidak ada dilewati. Layout mudah diuji dengan angka pasti.
- **`WorkflowMesh` (SVG).** Menggambar `line` (dipotong agar tidak menutupi kotak node) lalu
  `<g data-node-id>` berisi `<rect>`, `<text>`, dan `<title>` (tooltip detail). Node aktif
  diberi `data-active="true"` → CSS menyalakan garis tepi kuning. Warna node mengikuti
  `data-kind`: `software`, `process`, `artifact`, `handoff`.

## Alur satu klik

`pointerdown` → raycast → `onSelectAgent('orchestrator')` → `App.selectedAgentId` →
`AgentPopup` (dari data `AGENTS`) + `OfficeCanvas` → `scene.selectAgent` (cincin sorot).

## Latihan tanpa AI

Ubah satu node di `src/data/agents.ts` (label atau `column`), atau tambah edge
`{ from: 'pr-terima', to: 'ar-prd', label: 'catatan' }`, lalu lihat mesh di pop up berubah.

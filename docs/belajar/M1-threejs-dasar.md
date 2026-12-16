# M1 — Three.js dasar: kantor 3D dari data

## Inti yang perlu dipahami

- **Scene** = "dunia" tempat semua objek 3D hidup. Di proyek ini: `THREE.Scene`.
- **Camera** = mata yang melihat dunia. `PerspectiveCamera(50, aspect, 0.1, 100)` di `(0, 8, 11)`
  melihat ke `(0, 1, 0)` → seluruh ruangan dan meja masuk POV awal.
- **Renderer** = mesin yang menggambar scene dari sudut pandang camera ke `<canvas>`.
  `WebGLRenderer` dipasang ke dalam container React.
- **Mesh = Geometry + Material.** `BoxGeometry` menentukan bentuk, `MeshStandardMaterial`
  menentukan warna/permukaan. Satu mesh = satu objek yang bisa dipindah/diputar.
- **Scene-graph** = pohon objek (`scene → group → mesh`). Memindahkan `group` ikut
  memindahkan semua anaknya. Karena itu satu set meja (daun meja, kaki, stand, layar)
  dikelompokkan per agen di `(agent.desk.x, 0, agent.desk.z)`.
- **Lampu**: `HemisphereLight` (cahaya langit/lantai, lembut) + `DirectionalLight`
  (cahaya matahari berarah, memberi bayangan bentuk).
- **Render loop**: `requestAnimationFrame` memanggil `renderer.render(scene, camera)`
  tiap frame. Dihentikan dengan `cancelAnimationFrame` saat `dispose()`.
- **Resize**: ukuran canvas & `camera.aspect` mengikuti `container`; listener `window resize`
  dibuang saat dispose. Karena React StrictMode menjalankan mount → unmount → mount,
  `dispose()` wajib bersih (renderer, listener, canvas).

## Alur data M1

```
data/agents.ts (AGENTS)
      │  agents: Agent[]
      ▼
ui/OfficeCanvas.tsx  ──useEffect──►  office3d/OfficeScene.ts
   (React)                            (Three.js imperatif)
```

`OfficeScene` tidak tahu React; `OfficeCanvas` tidak tahu detail Three.js.
Menambah agen cukup menambah entri di `AGENTS` — meja & monitor ikut dibuat.

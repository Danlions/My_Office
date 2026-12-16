# M0 — Fondasi: Node, Vite, React, TypeScript, Git

Tujuan: proyek jalan (`npm run dev`), tes jalan (`npm test`), build jalan (`npm run build`), dan kamu paham mengapa tiap bagian ada.

---

## 1. Node, npm, Vite

- **Node.js** = runtime JavaScript di luar browser. `node -v` → v26.13.1 (kamu).
- **npm** = manajer paket bawaan Node. `npm -v` → 11.20.0.
- **Vite** = dev server sangat cepat (ES modules native) + bundler produksi (Rollup).
  - `npm run dev` → Vite menjalankan server dev, HMR (hot module replacement): ubah file → browser update tanpa refresh manual.
  - `npm run build` → Vite mem-bundle jadi file statis di `dist/` (HTML, JS, CSS, aset) siap deploy.
- **Perbedaan**: `dev` untuk development (source map, tidak diminify, HMR); `build` untuk produksi (minify, hash nama file, tree-shaking).

---

## 2. Struktur entry point

```
index.html          → titik masuk browser, memuat <div id="root"> + <script type="module" src="/src/main.tsx">
src/main.tsx        → React 18 createRoot, render <App /> ke #root, StrictMode
src/App.tsx         → komponen root kamu (saat ini hanya <h1>Agent Office</h1>)
```

Alur: browser baca `index.html` → unduh `main.tsx` (module ES) → React mount `App` ke `#root`.

---

## 3. Komponen, Props, State (React mental model singkat)

- **Komponen** = fungsi (atau class) yang menerima `props` dan mengembalikan JSX (deskripsi UI).
- **Props** = input read-only dari parent ke child (seperti argumen fungsi).
- **State** = data internal komponen yang bila berubah memicu re-render (`useState`, `useReducer`).
- **One-way data flow**: parent → props → child; state naik ke parent via callback.

Contoh mini:
```tsx
function Counter() {
  const [n, setN] = useState(0)
  return <button onClick={() => setN(n + 1)}>{n}</button>
}
```

---

## 4. TypeScript — kenapa kontrak data jadi jelas

- **Tipe statis** → error ketahuan saat ngetik/kompilasi, bukan di runtime.
- **Interface / type alias** = kontrak bentuk objek (mis. `Agent`, `AgentState`, `OfficeSnapshot`).
- **Generic** = tipe yang diparameterisasi (mis. `Record<string, AgentState>`).
- **Strict mode** (`"strict": true` di `tsconfig.json`) mengaktifkan: `noImplicitAny`, `strictNullChecks`, `strictFunctionTypes`, dll. — menangkap bug sebelum jalan.

Di proyek ini: semua domain (`domain/types.ts`) ditulis dulu sebagai tipe, lalu data & UI mengikuti kontrak itu. Kalau bentuk data berubah, TypeScript menunjukkan setiap tempat yang perlu diperbaiki.

---

## 5. Git — branch, commit, gate

- **Commit** = snapshot terstruktur (pesan singkat + deskriptif). Contoh: `feat: scaffold Vite React TS Agent Office`.
- **Branch** = garis pengembangan terpisah. Kita pakai `main` saja (proyek kecil, satu orang).
- **Gate** = commit khusus `gate: M0` setelah kamu lulus tantangan manual — bukti kamu paham, bukan cuma copy-paste.

---

## 6. Perintah yang akan dipakai

| Perintah | Fungsi |
|---|---|
| `npm install` | pasang dependensi dari `package.json` |
| `npm run dev` | jalankan Vite dev server (buka URL yang muncul) |
| `npm run build` | TypeScript check (`tsc --noEmit`) + Vite build ke `dist/` |
| `npm test` | jalankan Vitest (unit test) |
| `git add -A && git commit -m "..."` | commit semua perubahan |

---

## 7. Tantangan Gate M0 (kerjakan sendiri, tanpa AI)

1. Jalankan `npm run dev` → buka browser → lihat "Agent Office".
2. Jalankan `npm run build` → pastikan `dist/` terbentuk.
3. Buka `src/App.tsx`, tambahkan satu baris `<p>Saya paham alur Vite → main → App</p>` **tanpa bantuan AI**.
4. Lihat perubahan muncul di browser (HMR).
5. `git add -A && git commit -m "gate: M0"`.

Kalau ketiga langkah di atas lancar, M0 selesai.
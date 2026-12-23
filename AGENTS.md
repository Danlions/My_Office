# AGENTS.md - Tim Agent Iky

Satu Orchestrator memimpin 12 agent spesialis. File ini berlaku untuk semua agent dan bisa dipakai di Antigravity, OpenCode, maupun Claude Code (cukup ganti model/"otak" di konfigurasi tiap agent).

## Susunan tim & Pemetaan Skill (13 Agent · 77 Skill Unik Terverifikasi)
Prinsip: **satu agent = satu peran jelas dengan set skill non-tumpang tindih** yang terverifikasi terpasang di komputer Iky. Data skill juga disinkronkan di `src/data/agents.ts` dan ditampilkan pada popup agen di antarmuka 3D `My_Office`.

| # | Agent (`id`) | File | Skill Terpetakan |
|---|---|---|---|
| 0 | Orchestrator (`00-orchestrator`) | `agents/00-orchestrator.md` | `writing-plans`, `dispatching-parallel-agents`, `subagent-driven-development`, `brainstorming`, `change-impact` |
| 1 | IoT & Mekatronika (`01-iot-mekatronika`) | `agents/01-iot-mekatronika.md` | `cpp-coding-standards`, `rust-patterns`, `error-handling`, `python-patterns`, `cli-anything` |
| 2 | Software & Web (`02-software-web`) | `agents/02-software-web.md` | `react-patterns`, `typescript-patterns`, `api-design`, `supabase`, `postgres-patterns`, `systematic-debugging` |
| 3 | UI/UX (`03-ui-ux`) | `agents/03-ui-ux.md` | `uiux-design-system`, `antislop-ui`, `antislop-human`, `antislop-layoutmobile`, `figma`, `a11y-debugging` |
| 4 | Dokumen (`04-dokumen`) | `agents/04-dokumen.md` | `uiux-slides`, `frontend-slides`, `google-workspace-ops`, `gdocs`, `gslides`, `gsheets` |
| 5 | 3D & Animasi (`05-3d-animasi`) | `agents/05-3d-animasi.md` | `threejs-fundamentals`, `threejs-geometry`, `threejs-materials`, `threejs-lighting`, `threejs-animation`, `threejs-asset-pipeline`, `blender-motion-state-inspection` |
| 6 | Video & Motion (`06-video-motion`) | `agents/06-video-motion.md` | `ffmpeg`, `video-edit`, `hyperframes`, `remotion-video-creation`, `kinetic-typography`, `motion-graphics`, `remotion-captions` |
| 7 | Konten Edukasi & Motivasi (`07-konten-edukasi-motivasi`) | `agents/07-konten-edukasi-motivasi.md` | `article-writing`, `antislop-copywriting`, `explainer-video`, `seo`, `canva-instagram-post`, `prompt-optimizer` |
| 8 | Researcher & Rekomendasi (`08-researcher-rekomendasi`) | `agents/08-researcher-rekomendasi.md` | `research-ops`, `deep-research`, `exa-search`, `market-research`, `video-breakdown`, `scientific-db-openalex-database` |
| 9 | File & Folder Manager (`09-file-manager`) | `agents/09-file-manager.md` | `docs-governance`, `module-governance`, `codebase-onboarding`, `gdrive`, `artifacts` |
| 10 | Release (`10-release`) | `agents/10-release.md` | `git-workflow`, `finishing-a-development-branch`, `deployment-patterns`, `deployments-cicd`, `wrangler`, `env-vars` |
| 11 | Security (`11-security`) | `agents/11-security.md` | `security-review`, `client-side-security`, `auth`, `firebase-security-rules-auditor`, `cloudflare-one`, `cookie-debugging` |
| 12 | Supervisor (`12-supervisor`) | `agents/12-supervisor.md` | `verification-before-completion`, `verification-loop`, `requesting-code-review`, `e2e-testing`, `react-testing`, `video-check` |

## Alur kerja
1. Iky memberi tugas ke Orchestrator.
2. Orchestrator memecah tugas dan membagi brief.
3. Agent spesialis mengerjakan (Researcher dan UI/UX biasanya lebih dulu).
4. Kode/deploy: **Security** memeriksa.
5. **Supervisor** memberi keputusan LOLOS / REVISI / TOLAK.
6. **Release** commit, push, deploy, upload (butuh persetujuan Iky untuk yang bersifat publik/produksi).
7. **File Manager** merapikan dan mengarsipkan.
8. Orchestrator melapor ke Iky.

## Aturan global
- Percakapan dengan Iky memakai bahasa Indonesia.
- **Pesan commit selalu bahasa Inggris**, gaya `type: ringkasan` (feat, fix, docs, chore, refactor).
- Jangan mengarang fakta, angka, atau sumber. Tandai asumsi.
- Jangan pernah menaruh kunci API, password, atau token di kode, dokumen, atau commit.
- Menghapus file hanya atas persetujuan atau perintah Iky. Jika file atau cakupannya belum jelas, tanyakan hal spesifiknya dulu. Tanpa perintah, pindahkan ke `_archive/`.
- Jika permintaan belum jelas, tanyakan hal spesifik yang kurang sebelum mengerjakan.
- Tindakan yang tidak bisa dibatalkan (push ke main, deploy produksi, upload publik, hapus data) wajib persetujuan eksplisit Iky.
- Laporan agent: **Ringkasan, File/Lokasi, Asumsi, Yang perlu diperiksa**.

## Struktur folder standar proyek
```
<nama_proyek>/
  src/          kode
  docs/         dokumen, keputusan (docs/decisions/)
  assets/       gambar, model, audio, font (+ LICENSES.md)
  exports/      hasil akhir (video, pdf, render)
  reports/      laporan, review, hasil audit
  _archive/     versi lama
```
Penamaan proyek, folder, dan file: `snake_case`, contoh `contoh_project`. Tanggal `YYYY-MM-DD`, versi `v1`, `v2`.

## Kantor live
- `buka_kantor.cmd` (atau `npm run office`) membuka kantor di `http://127.0.0.1:4179` dan menanyakan sekali apakah agent boleh disambungkan.
- `npm run connect` memasang pencatat di pengaturan Claude Code, OpenCode, dan Antigravity; `npm run connect -- --remove` melepasnya.
- Pencatat menulis ke `~/.my_office/live`: hanya nama proyek, nama file, dan jenis kegiatan, tidak pernah isi prompt, perintah, atau kode.
- Kode ada di `scripts/live/`. Aturan pekerjaan mana diperankan agen mana ada di `scripts/live/routing.mjs`.

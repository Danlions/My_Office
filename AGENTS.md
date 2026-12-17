# AGENTS.md — My_Office (Agent Office 3D)

Dokumen ini dibaca oleh semua agent (Antigravity, OpenCode, Claude Code).
Setiap agen memiliki satu peran jelas, daftar skill khusus yang terverifikasi, dan file spesifikasi terpisah di folder `agents/<id>.md`. Data skill juga disinkronkan di `src/data/agents.ts` dan ditampilkan pada popup agen di antarmuka 3D.

## Proyek
Kantor 3D interaktif multi-agen berbasis web (**44m x 28m**, 15 ruangan + overview, Ruangan Server MCP, audio prosedural, mode Siang/Malam, Hide Lampu/Hide Name, bahasa ID/EN) menggunakan **Three.js + React 18 + TypeScript + Vite + Vitest**.

## Tim Multi-Agen & Pemetaan Skill (10 Tim · 20 Agen · 97 Skill Unik)
Prinsip: **satu agen = satu peran/fokus jelas dengan set skill non-tumpang tindih**; satu tim spesialis terdiri dari beberapa agen yang saling melengkapi.

| Tim | Agent (`id`) | Spesifikasi | Fokus Tunggal | Skill Terpetakan |
|---|---|---|---|---|
| **Orchestrator** | `orchestrator` | `agents/orchestrator.md` | Koordinasi, PRD, delegasi paralel, gerbang verifikasi & approval | `writing-plans`, `dispatching-parallel-agents`, `subagent-driven-development`, `change-impact`, `verification-before-completion` |
| **Tim VideoProducer** | `video-editor` | `agents/video-editor.md` | Editing timeline, clipping, beat JJ, talking-head cut, spec ekspor | `ffmpeg`, `video-edit`, `talking-head-cut`, `shot-composition`, `video-delivery-specs` |
| **Tim VideoProducer** | `video-colorist` | `agents/video-colorist.md` | Color grading sinematik, LUT, transkripsi & animasi subtitle | `visual-style`, `media-use`, `speech-to-text`, `remotion-captions`, `caption-animation` |
| **Tim VideoProducer** | `video-motion` | `agents/video-motion.md` | Motion graphic, kinetic typography, lyric, lower-third & animasi SVG | `hyperframes`, `remotion-video-creation`, `kinetic-typography`, `motion-graphics`, `lower-thirds`, `svg-character-animation` |
| **Tim Script & Technical Writer** | `script-trend` | `agents/script-trend.md` | Pencarian & bedah referensi video tren online/lokal shot-by-shot | `video-breakdown`, `video-understand`, `video-download`, `style-sampling`, `reverse-any-video` |
| **Tim Script & Technical Writer** | `script-writer` | `agents/script-writer.md` | Naskah video dua kolom, copywriting bebas klise, prompt & SEO | `article-writing`, `antislop-copywriting`, `explainer-video`, `prompt-optimizer`, `seo` |
| **Team Design** | `design-3d` | `agents/design-3d.md` | Pemodelan 3D, geometri prosedural, material PBR, cahaya & glTF/GLB | `threejs-fundamentals`, `threejs-geometry`, `threejs-materials`, `threejs-lighting`, `threejs-asset-pipeline` |
| **Team Design** | `design-visual` | `agents/design-visual.md` | Deck PPT eksekutif, desain Canva, design token & UI craft | `canva-cli`, `canva-brand-check`, `uiux-slides`, `frontend-slides`, `uiux-design-system`, `antislop-ui` |
| **Tim Programmer Software** | `dev-coder` | `agents/dev-coder.md` | Implementasi fitur TypeScript/React/Python, API & standar kode | `typescript-patterns`, `react-patterns`, `python-patterns`, `api-design`, `coding-standards` |
| **Tim Programmer Software** | `dev-debugger` | `agents/dev-debugger.md` | Debugging sistematis, optimasi FPS WebGL, memori & error handling | `systematic-debugging`, `threejs-performance`, `memory-leak-debugging`, `debug-optimize-lcp`, `error-handling` |
| **Tim Research** | `research-analyst` | `agents/research-analyst.md` | Pengumpulan bukti, deep research, neural search & literatur ilmiah | `research-ops`, `deep-research`, `exa-search`, `market-research`, `scientific-db-openalex-database` |
| **Tim Research** | `research-synth` | `agents/research-synth.md` | Sintesis tematik, evaluasi metodologi, diagram Mermaid & opsi solusi | `scientific-thinking-literature-review`, `scientific-thinking-scholar-evaluation`, `beautiful-mermaid`, `brainstorming` |
| **Tim Reviewer** | `reviewer-qa` | `agents/reviewer-qa.md` | Tes otomatis Vitest/RTL/Playwright/pytest & gerbang verifikasi | `tdd-workflow`, `react-testing`, `e2e-testing`, `verification-loop`, `python-testing` |
| **Tim Reviewer** | `reviewer-ux` | `agents/reviewer-ux.md` | Audit a11y WCAG, Chrome DevTools, QC render video & mutu visual | `a11y-debugging`, `chrome-devtools`, `video-check`, `antislop-human`, `requesting-code-review` |
| **Tim Report** | `report-analyst` | `agents/report-analyst.md` | Laporan eksekutif, metrik proyek & deck capaian (Docs/Sheets/Slides) | `google-workspace-ops`, `gdocs`, `gsheets`, `gslides` |
| **Tim Report** | `report-template` | `agents/report-template.md` | Templating laporan, tata kelola dokumen, onboarding & standar SOP | `docs-governance`, `codebase-onboarding`, `slideshow`, `writing-skills` |
| **Tim Deploy & Git** | `deploy-git` | `agents/deploy-git.md` | Branching Git, worktree, commit konvensional, integrasi & release tag | `git-workflow`, `finishing-a-development-branch`, `using-git-worktrees`, `artifacts` |
| **Tim Deploy & Git** | `deploy-ops` | `agents/deploy-ops.md` | Pipeline CI/CD, Vercel/Cloudflare/Docker deploy & env vars aman | `deployment-patterns`, `deployments-cicd`, `docker-patterns`, `wrangler`, `env-vars` |
| **Tim Security** | `sec-auditor` | `agents/sec-auditor.md` | Audit keamanan kode, CSP, iframe sandbox, firewall & security rules | `security-review`, `client-side-security`, `vercel-firewall`, `firebase-security-rules-auditor` |
| **Tim Security** | `sec-compliance` | `agents/sec-compliance.md` | Redaksi rahasia, PBKDF2 access lock, cookie/privasi & zero-trust MCP | `auth`, `access-protected-vercel-deployment`, `cookie-debugging`, `cloudflare-one`, `firebase-auth-basics` |

> **Catatan Arsip Fase 1**: File `agents/layout-planner.md`, `agents/architecture-modeler.md`, `agents/scene-engineer.md`, dan `agents/qa-agent.md` tetap dipertahankan sebagai arsip spesifikasi Fase 1 agar tautan historis di `docs/handoff/` dan `docs/plan/` tidak rusak. Peran operasional aktifnya kini dijalankan oleh `design-3d`, `dev-coder`, `dev-debugger`, dan `reviewer-qa` / `reviewer-ux`.

## Aturan Umum (berlaku untuk semua agent)
1. **Orchestrator adalah satu-satunya pemberi tugas.** Agent lain tidak saling menugaskan langsung tanpa melewati Orchestrator.
2. **Satu agen, satu peran/skill jelas.** Gunakan skill yang terpetakan pada file `agents/<id>.md` masing-masing; jika butuh keahlian di luar cakupan, kembalikan ke Orchestrator.
3. **Kepemilikan folder.** Hanya edit folder milikmu (lihat tabel di bawah). Butuh perubahan lintas folder? Minta lewat Orchestrator.
4. **Serah-terima lewat file.** Setiap tugas selesai dengan satu file handoff di `docs/handoff/<nomor>-<id>-<tugas>.md`.
5. **Satu tugas, satu hasil yang bisa dicek.** Selalu sertakan bukti nyata: output tes, build, screenshot, ffprobe, atau daftar sumber terverifikasi.
6. **Jangan menebak dan jangan commit secret.** Tulis asumsi secara eksplisit (`ASUMSI:`), dan blokir seluruh token/kunci API/file `.env` agar tidak pernah masuk commit.
7. **Pesan commit ditulis dalam bahasa Inggris**, format `type: short summary` (contoh: `feat: map skills across 20 specialist agents`).
8. **Komunikasi dengan pengguna dalam bahasa Indonesia.**

## Kepemilikan Folder
| Folder / File | Pemilik |
|---|---|
| `docs/plan/`, `docs/handoff/`, `AGENTS.md` | Orchestrator (`orchestrator`) |
| `assets/video/cuts/`, `assets/video/exports/` | Video Editor & Clipper (`video-editor`) |
| `assets/video/graded/`, `assets/video/subtitles/` | Colorist & Subtitler (`video-colorist`) |
| `assets/video/motion/`, `assets/video/final/` | Motion & Kinetic Artist (`video-motion`) |
| `docs/scripts/references/` | Trend & Reference Hunter (`script-trend`) |
| `docs/scripts/final/`, `docs/belajar/` | Script & Technical Writer (`script-writer`) |
| `assets/architecture/`, `assets/3d/`, `public/models/`, `docs/layout/` | 3D & Component Designer (`design-3d`) |
| `assets/design/`, `docs/design/` | PPT & Canva Designer (`design-visual`) |
| `src/` (fitur & build), `scripts/`, `vite.config.ts`, `index.html` | Tim Programmer Software (`dev-coder`, `dev-debugger`) |
| `docs/research/sources/` | Research Analyst (`research-analyst`) |
| `docs/research/briefs/` | Data Synthesizer (`research-synth`) |
| `tests/`, `src/**/*.test.*`, `docs/qa/` | Tim Reviewer (`reviewer-qa`, `reviewer-ux`) |
| `docs/reports/`, `docs/templates/` | Tim Report (`report-analyst`, `report-template`) |
| `.gitignore`, `CHANGELOG.md`, `vercel.json`, `public/_headers`, `.github/workflows/` | Tim Deploy & Git (`deploy-git`, `deploy-ops`) |
| `src/security/`, `docs/security/` | Tim Security (`sec-auditor`, `sec-compliance`) |

## Format Handoff (`docs/handoff/<nomor>-<id>-<tugas>.md`)
```
# Handoff: <judul tugas>
Agent: <id>
Status: selesai | sebagian | terblokir
## Yang dikerjakan
## File yang dibuat/diubah
## Bukti (screenshot / output tes / denah / ffprobe)
## ASUMSI
## Masalah terbuka / butuh keputusan
```

## Alur Kerja Multi-Tim
1. **Perencanaan**: `orchestrator` menerima tujuan, menulis PRD/milestone di `docs/plan/`, dan memecah tugas paralel.
2. **Riset & Naskah**: `research-analyst` -> `research-synth` dan `script-trend` -> `script-writer` bekerja paralel.
3. **Produksi**: Tim VideoProducer (`video-editor` -> `video-colorist` -> `video-motion`), Team Design (`design-3d`, `design-visual`), dan Tim Programmer Software (`dev-coder` -> `dev-debugger`) mengeksekusi implementasi.
4. **Audit Keamanan & Review**: Tim Security (`sec-auditor`, `sec-compliance`) dan Tim Reviewer (`reviewer-qa`, `reviewer-ux`) memvalidasi keamanan, tes, visual, dan kualitas akhir.
5. **Approval Manusia**: `orchestrator` mempresentasikan seluruh bukti hasil di Ruang Meeting Utama untuk persetujuan pengguna.
6. **Rilis & Laporan**: Tim Deploy & Git (`deploy-git` -> `deploy-ops`) menerbitkan rilis sementara Tim Report (`report-template`, `report-analyst`) menyusun laporan final dan arsip.

## Portabilitas
- **OpenCode**: membaca `AGENTS.md` ini langsung. Salin file `agents/*.md` ke folder agent OpenCode untuk dipanggil sebagai subagent.
- **Claude Code**: salin `agents/*.md` ke `.claude/agents/`. Frontmatter `name`, `description`, `mode`, `skills`, dan `tools` sudah kompatibel.
- **Antigravity**: gunakan tiap file `agents/<id>.md` sebagai definisi peran subagent dan rujukan skill.
- Frontmatter bisa berbeda antar tool. Jika ada field yang tidak dikenali, abaikan atau hapus field tersebut—isi instruksi dan pemetaan skill tetap berlaku.

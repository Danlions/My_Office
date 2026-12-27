# AGENTS.md - Tim Agent Iky

Satu Orchestrator memimpin 18 agent spesialis. File ini berlaku untuk semua agent dan bisa dipakai di Antigravity, OpenCode, maupun Claude Code (cukup ganti model/"otak" di konfigurasi tiap agent).

## Susunan tim & Pemetaan Skill (19 Agent · 180 Skill Unik)
Prinsip: **satu agent = satu peran jelas dengan set skill sendiri** dari gudang skill di komputer Iky (dibaca 2026-12-27). Hanya `ui-ux-design` yang dipakai dua agent, UI/UX dan Dokumen. Data skill juga disinkronkan di `src/data/agents.ts` dan ditampilkan pada popup agen di antarmuka 3D `My_Office`.

| # | Agent (`id`) | File | Skill Terpetakan |
|---|---|---|---|
| 0 | Orchestrator (`00-orchestrator`) | `agents/00-orchestrator.md` | `writing-plans`, `brainstorming`, `dispatching-parallel-agents`, `subagent-driven-development`, `change-impact`, `tim-agent-iky`, `using-superpowers`, `writing-skills`, `writing-for-agents`, `executing-plans`, `claude-background-handoff`, `conversation-to-spec`, `decision-questionnaire`, `executive-assistant`, `grilling`, `issue-triage`, `large-work-planning`, `matt-pocock-skill-router`, `matt-pocock-skills-setup`, `message-repitch`, `plan-grilling`, `plan-grilling-with-docs`, `plan-to-tickets`, `prompt-optimizer`, `session-handoff`, `software-factory`, `workflow-spec-grilling` |
| 1 | IoT & Mekatronika (`01-iot-mekatronika`) | `agents/01-iot-mekatronika.md` | `cpp-coding-standards`, `rust-patterns`, `python-patterns`, `error-handling`, `cli-anything` |
| 2 | Software & Web (`02-software-web`) | `agents/02-software-web.md` | `vercel-web`, `typescript-patterns`, `api-design`, `supabase`, `systematic-debugging`, `frontend-patterns`, `nextjs-turbopack`, `vue-patterns`, `typescript-expert`, `migrate-to-shoehorn`, `diagnosing-bugs`, `spec-implementation`, `ticket-graph-implementation` |
| 3 | UI/UX (`03-ui-ux`) | `agents/03-ui-ux.md` | `ui-ux-design`, `antislop`, `a11y-debugging`, `design-system`, `unslop`, `ui-canvas`, `throwaway-prototype`, `visual-style` |
| 4 | Dokumen (`04-dokumen`) | `agents/04-dokumen.md` | `frontend-slides`, `ui-ux-design`, `google-workspace`, `perfect-docs`, `beautiful-mermaid`, `slideshow` |
| 5 | 3D & Animasi (`05-3d-animasi`) | `agents/05-3d-animasi.md` | `threejs`, `blender-motion-state-inspection`, `sand3d`, `jolteon`, `blockbench-plugins`, `bonedry`, `hullyeah`, `sculta`, `character-rigging`, `pose-library-design`, `svg-character-animation`, `rig-2d-pngtuber` |
| 6 | Video & Motion (`06-video-motion`) | `agents/06-video-motion.md` | `ffmpeg-video-editing`, `hyperframes`, `remotion`, `kinetic-typography`, `motion-graphic-3d`, `animation-principles`, `caption-animation`, `dreamina-canvas-cli`, `editable-export`, `figma`, `ghost-editor`, `heygen-avatar`, `heygen-translate`, `heygen-video`, `lower-thirds`, `make-the-film`, `media-picker`, `motion-graphics`, `runway-studio`, `shot-composition`, `talking-head-cut`, `tren-sync-sound`, `video-check`, `video-delivery-specs`, `video-download`, `video-understand`, `media-use`, `reverse-any-video`, `style-sampling` |
| 7 | Konten Edukasi & Motivasi (`07-konten-edukasi-motivasi`) | `agents/07-konten-edukasi-motivasi.md` | `article-writing`, `antislop-copywriting`, `explainer-video`, `seo`, `canva-instagram-post`, `long-form-writing`, `interactive-teaching`, `scaffold-exercises` |
| 8 | Researcher & Rekomendasi (`08-researcher-rekomendasi`) | `agents/08-researcher-rekomendasi.md` | `current-state-research`, `deep-research`, `exa-search`, `market-research`, `video-breakdown`, `primary-source-research` |
| 9 | File & Folder Manager (`09-file-manager`) | `agents/09-file-manager.md` | `docs-governance`, `module-governance`, `codebase-onboarding`, `domain-modeling`, `code-tour`, `codebase-design`, `improve-codebase-architecture`, `typescript-deep-modules-setup` |
| 10 | Release (`10-release`) | `agents/10-release.md` | `git-workflow`, `deployment-patterns`, `wrangler`, `vercel-deploy`, `upload-and-release`, `git-guardrails-claude-code`, `finishing-a-development-branch`, `using-git-worktrees`, `pull-request-writing`, `bash-wizard-generator`, `terraform-patterns`, `kubernetes-patterns` |
| 11 | Security (`11-security`) | `agents/11-security.md` | `security-review`, `firebase-security-rules-auditor`, `cloudflare-one`, `vercel-security`, `cookie-debugging` |
| 12 | Supervisor (`12-supervisor`) | `agents/12-supervisor.md` | `verification-before-completion`, `verification-loop`, `requesting-code-review`, `code-review`, `e2e-testing`, `receiving-code-review`, `session-retrospective`, `diagnosing-superpowers`, `tdd-testing`, `python-testing`, `react-testing` |
| 13 | Audio & Voice (`13-audio-voice`) | `agents/13-audio-voice.md` | `elevenlabs`, `sound-effects`, `transcribe` |
| 14 | Backend Multi-bahasa (`14-backend-bahasa`) | `agents/14-backend-bahasa.md` | `golang-patterns`, `fastapi-patterns`, `postgres-patterns`, `docker-patterns`, `database-migrations`, `coding-standards`, `django-patterns`, `dotnet-patterns`, `java-coding-standards`, `kotlin-patterns`, `laravel-patterns`, `nestjs-patterns`, `prisma-patterns`, `mysql-patterns`, `redis-patterns`, `springboot-patterns`, `artifacts` |
| 15 | OpenMotion & Game (`15-openmotion-game`) | `agents/15-openmotion-game.md` | `openmotion-video`, `openmotion-game` |
| 16 | Riset Akademik (`16-riset-akademik`) | `agents/16-riset-akademik.md` | `academic-literature-search`, `academic-review` |
| 17 | Windows Ops (`17-windows-ops`) | `agents/17-windows-ops.md` | `windows-file-management`, `app-installer-uninstaller` |
| 18 | Minecraft Studio (`18-minecraft-studio`) | `agents/18-minecraft-studio.md` | `minecraft-movie`, `minecraft-parody`, `minecraft-skin`, `minecraft-world`, `avatar-2d-canvas` |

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

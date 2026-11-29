# Checklist setup n8n + OmniSUS

## Wajib supaya jalan di web asli
- [ ] **Vercel Environment Variables, lalu Redeploy**
  - `N8N_WEBHOOK_URL` = link tunnel n8n + `/webhook/sus-assessment`
  - `N8N_WEBHOOK_SECRET` = sama dengan yang dipakai di n8n
  - `APP_URL` dan `BETTER_AUTH_URL` = `https://omnisus.vercel.app`
- [ ] **Deploy endpoint baru** `/api/n8n/stats` (commit + push) supaya `umkm-monitoring` tidak 404
- [ ] **Isi secret di node HTTP Request** workflow `umkm-monitoring` (ganti `GANTI_N8N_WEBHOOK_SECRET`)

## Di n8n
- [ ] **`WEBHOOK_URL` di `n8n-umkm/docker-compose.yml`** masih link lama; ganti dengan link tunnel aktif, lalu `docker compose up -d`
- [ ] **Telegram** di `umkm-monitoring`: ganti `GANTI_CHAT_ID`, pasang credential bot
- [ ] **Hapus duplikat `sus-reminder`**, sisakan satu yang aktif
- [ ] **Nonaktifkan `umkm-monitoring`** setelah uji selesai

## Tugas dari soal yang belum dikerjakan
- [ ] `umkm-predict`: uji tujuh data nilai batas (butuh tabel KB-2), banding Test URL vs Production URL, jelaskan Execution Log
- [ ] `umkm-monitoring`: ubah jadwal ke `0 7 * * *` dan jelaskan artinya (tiap hari jam 07:00), kembalikan ke `*/10`, tunggu dua eksekusi, cek selisih sekitar 10 menit

## Yang perlu diingat
- Link Cloudflare Quick Tunnel berubah tiap container di-restart. Cek: `docker logs cf-tunnel`. Kalau berubah, ulangi langkah Vercel dan `WEBHOOK_URL`.
- Docker dan laptop harus menyala saat demo (n8n jalan di laptop).
- Kembalikan `.env.local` ke nilai lokal kalau mau login di localhost: `BETTER_AUTH_URL=http://localhost:3000`, hapus `APP_URL`.
- Rotasi secret yang pernah ter-paste di chat kalau dipakai di produksi (`openssl rand -hex 32`).

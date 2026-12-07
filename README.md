<div align="center">

<img src="docs/banner.svg" alt="Arcade: sales and billing, from quote to payment" width="100%">

<br>

![Next.js](https://img.shields.io/badge/Next.js-16-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-7-2D3748?style=for-the-badge&logo=prisma&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-AlmaLinux_9-2496ED?style=for-the-badge&logo=docker&logoColor=white)

**[Features](#-features)** &nbsp;•&nbsp; **[Screenshots](#-screenshots)** &nbsp;•&nbsp; **[Install](#-install-on-an-almalinux-9-server)** &nbsp;•&nbsp; **[Development](#-development)** &nbsp;•&nbsp; **[Security](#-security-notes)**

</div>

---

Arcade takes a sale from the first quotation to the final receipt, with your letterhead on every
document and your data on your own server. The **Sales module is complete**.

```mermaid
flowchart LR
    A([📝 Quote]) -->|accepted| B([📦 Purchase order])
    B --> C([🧾 Invoice])
    C --> D([💰 Payment])
    D --> E([✅ Receipt])
    A -.->|changes| R([🔁 Revision R1, R2…])
    R -.-> A
```

## ✨ Features

<table>
<tr>
<td width="50%" valign="top">

### 💼 Sales
- Quotations with discounts and **live preview**
- **Revisions** (`-R1`, `-R2`) and one-click duplicate
- Customer purchase orders
- Invoices, part payments and **receipts**
- Dashboard of what needs attention
- **QAR · AED · KWD · USD · GBP**, never mixed

</td>
<td width="50%" valign="top">

### 🎨 Documents
- Own **logo, header, footer, watermark**
- Separate templates for quote, invoice, receipt
- Preview while you edit
- Print or save as PDF from the browser
- **Light and dark** themes
- Installable as an app (PWA)

</td>
</tr>
<tr>
<td valign="top">

### 🗄️ Archive
- Old quotes, invoices, POs, receipts and work completion certificates
- **OCR** reads scanned files, in English and Arabic
- OCR runs on your server; files are not sent elsewhere

</td>
<td valign="top">

### 🛡️ Administration
- Roles: Admin, Sales, Accounts, Manager
- Password change and reset, **activity log**
- **Backup, restore, scheduled backups**
- Backups verified by a real test restore
- Scrolling **announcement banner**

</td>
</tr>
</table>

## 📸 Screenshots

![Dashboard](docs/screenshots/dashboard.png)

<table>
<tr>
<td width="50%"><img src="docs/screenshots/quotes.png" alt="Quotes list"><p align="center"><b>Quotes</b></p></td>
<td width="50%"><img src="docs/screenshots/new-quote.png" alt="New quote with live preview"><p align="center"><b>New quote with live preview</b></p></td>
</tr>
<tr>
<td><img src="docs/screenshots/templates.png" alt="Print templates"><p align="center"><b>Print templates</b></p></td>
<td><img src="docs/screenshots/dashboard-dark.png" alt="Dark mode"><p align="center"><b>Dark mode</b></p></td>
</tr>
</table>

<sub>All screenshots use made-up demo data.</sub>

## 🚀 Install on an AlmaLinux 9 server

On any Linux computer with this repository, build the one-file installer, copy it to the
server and run it. The server needs internet access.

```bash
installer/build-installer.sh                    # creates dist/arcade-installer-<date>.run
scp dist/arcade-installer-*.run user@server:
ssh -t user@server 'sudo bash arcade-installer-*.run'
```

The installer installs Docker, generates secrets in `/opt/arcade/.env`, asks for the admin
password and serves the app on port 8998 (change with `--port` and `--url`).

| Command | Does |
| --- | --- |
| `sudo arcade status` | Show the running services |
| `sudo arcade logs` | Follow the application log |
| `sudo arcade restart` | Restart the app |
| `sudo arcade backup` | Save a database backup to `/opt/arcade/backups` |
| `sudo arcade reset-password admin` | Reset a forgotten password |

**Upgrade:** run a newer installer. Data is kept, and backed up first.
**Move existing data:** download a backup under Settings → Maintenance and restore it on the new server.

## 🐳 Run with Docker Compose

```bash
cp .env.example .env     # set POSTGRES_PASSWORD, AUTH_SECRET and NEXTAUTH_URL
docker compose up --build -d

# create the first admin (once)
read -rs NEW_PASSWORD && export NEW_PASSWORD
docker compose run --rm -e NEW_PASSWORD migrate node prisma/set-password.mjs create
```

The app is at `http://localhost:8998` (set `APP_PORT` to change it).

## ☁️ Run on a Google Cloud VM

The app is served on port 8998. The VM needs at least 8 GB free on `/var`.

**1. Start the app.** In the VM's SSH window (AlmaLinux):

```bash
sudo dnf -y install git
git clone https://github.com/soorajacontec/arcade
cd arcade
sudo bash run-docker.sh
```

The script installs Docker if needed, creates `.env` with random secrets, builds and starts
the app, and asks for the admin password on the first run. It uses the VM's external IP; to use
another address, run `sudo HOST=<address> bash run-docker.sh`.

**2. Open the firewall** from Cloud Shell, using your own public IP. Add `--network=<name>`
if the VM is not on the `default` network.

```bash
gcloud compute firewall-rules create allow-arcade-8998 --allow=tcp:8998 --source-ranges=<your-ip>/32
```

**3. Open** `http://<vm-external-ip>:8998`. Reserve the external IP as static so it does not change.

**Already running on another port?**

- Docker Compose: get the latest code, then run `bash change-port.sh` in the app's folder.
- Installer: run a newer installer with `--port 8998 --url http://<vm-external-ip>:8998`.

If sign-in shows "There was a problem with the server configuration", check the application log
(`sudo docker compose -p arcade logs app`) and make sure `AUTH_SECRET` is set in `.env`.

## 🧑‍💻 Development

Requires Node.js 24+, Docker and npm. The OCR and backup features also need `tesseract`,
`poppler-utils` and the PostgreSQL 16 client tools; the Docker image already includes them.

```bash
docker run -d --name arcade-postgres-dev \
  -e POSTGRES_DB=arcade -e POSTGRES_USER=arcade -e POSTGRES_PASSWORD=arcade \
  -p 5433:5432 -v arcade-dev-pgdata:/var/lib/postgresql/data postgres:16

cp .env.example .env     # set DATABASE_URL to port 5433 and a real AUTH_SECRET (npx auth secret)
npm install
npx prisma migrate dev
npx prisma db seed       # demo customer and admin / admin123 (development only)
npm run dev              # http://localhost:8998
```

`npm run lint` runs ESLint. `npm run build` forces webpack because the PWA plugin does not
support Turbopack.

## ⚙️ Configuration

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection |
| `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD` | Database container credentials |
| `AUTH_SECRET` | Signs login sessions; long and random |
| `NEXTAUTH_URL` | Address people use to reach the app |
| `APP_PORT` | Published port (Docker Compose) |
| `APP_TIME_ZONE` | Log and schedule time zone (default `Asia/Qatar`) |
| `OCR_LANGUAGES` | Tesseract languages |
| `BACKUP_DIR` | Where server-side backups are kept |

`APP_TIME_ZONE`, `OCR_LANGUAGES` and `BACKUP_DIR` are read by the app but not passed through
`docker-compose.yml`; add them under the `app` service to change them.

## 🧱 Stack

Next.js 16 (App Router, server actions) · React 19 · TypeScript · Tailwind CSS 4 · shadcn/ui on
Base UI · Prisma 7 · PostgreSQL 16 · Auth.js v5 · Docker on AlmaLinux 9

## 🔒 Security notes

- Never commit `.env`, database backups or real customer data.
- A backup file contains all data, including password hashes. Store it securely.
- The app serves plain HTTP. Before exposing it beyond a trusted network, put it behind an
  HTTPS reverse proxy. There is no limit on repeated sign-in attempts yet.

## 📄 License

Proprietary. All rights reserved.

---

<div align="center"><sub>Built for offices that quote, deliver and invoice.</sub></div>

# Odd Tuple — Deployment & Redeploy Guide

This document describes the production hosting setup for **https://oddtuple.com** and the standard workflow for redeploying future updates.

## Infrastructure Overview

| Component | Value |
| :--- | :--- |
| **Production URL** | https://oddtuple.com (`www.oddtuple.com` → `301` to apex) |
| **DNS / CDN** | Cloudflare (proxied `A` records pointing to `51.89.167.41`) |
| **VPS Host** | `51.89.167.41` (`vps-5df42445`, Ubuntu 24.04.4 LTS) |
| **SSH User** | `ubuntu` (key-only auth; password SSH disabled) |
| **Deploy SSH Key** | `~/.ssh/oddtuple_deploy_ed25519` *(stored locally, never committed)* |
| **Web Server** | Caddy (`/etc/caddy/Caddyfile`) |
| **TLS Certificates** | Automatic Let's Encrypt via Caddy (auto-renewed; compatible with Cloudflare Full / Full Strict) |
| **Web Root** | `/var/www/oddtuple` |

## What Gets Deployed

Only the static website files are served in production:

- **Deploy:** `index.html`, `style.css`, `privacy.css`, `main.js`, `privacy.js`, `assets/`, `games/`
- **Do not deploy:** `.git/`, `.github/`, `.gitignore`, `scripts/`, `README.md`, `DEPLOYMENT.md`, `package.json`, `preview.mjs`

## Automated CI & Release Deploys (GitHub Actions)

### Continuous Integration (`.github/workflows/ci.yml`)

Runs automatically on every push to `main` and every pull request:
- Zero-dependency check suite (`node scripts/check.mjs` / `npm run check`):
  - JSON & JavaScript syntax checks (`node --check`) and lint rules
  - CSS brace balance & local `url(...)` asset verification
  - HTML document structure & local `src`/`href`/`poster` integrity
  - WebVTT subtitle format validation
  - Live `preview.mjs` smoke tests (MIME types, HTTP `206` video range streaming, and `404` checks on non-public files)

### Automatic Production Deploy (`.github/workflows/deploy.yml`)

Triggers automatically when a **GitHub Release is published** (or manually via **Actions → Deploy to Production → Run workflow**):
1. Runs `node scripts/check.mjs` first so broken releases are never deployed.
2. Syncs only the production static files to `/var/www/oddtuple` via `rsync --delete` over SSH (using a dedicated Ed25519 deploy key and pinned `VPS_HOST_KEY`).
3. Optionally purges Cloudflare edge cache if Cloudflare secrets are configured.
4. Verifies `https://oddtuple.com/` returns HTTP `200`.

#### Required GitHub Repository Secrets (**Settings → Secrets and variables → Actions**)

| Secret | Value |
| :--- | :--- |
| `VPS_HOST` | `51.89.167.41` |
| `VPS_USER` | `ubuntu` |
| `VPS_SSH_KEY` | Private key contents of `~/.ssh/oddtuple_gha_ed25519` |
| `VPS_HOST_KEY` | `51.89.167.41 ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIFmEpjFwTQFoAOQMiQT/sZIxP5N1jjGz7XqEMbNz34fa` |
| `CLOUDFLARE_ZONE_ID` *(optional)* | Zone ID from Cloudflare Dashboard → `oddtuple.com` → Overview |
| `CLOUDFLARE_API_TOKEN` *(optional)* | Cloudflare API token with **Zone → Cache Purge → Purge** permission |

## Manual Redeploy (Fallback)

### 1. Verify Locally & Push to Git

```powershell
npm start
# Preview at http://127.0.0.1:4173, then commit and push:
git status
git add .
git commit -m "Describe your update"
git push origin main
```

### 2. Upload the New Version to the VPS

#### Option A — Windows PowerShell (clean staging swap, removes stale files)

```powershell
$KEY = "$HOME\.ssh\oddtuple_deploy_ed25519"
$SSH = "C:\Program Files\Git\usr\bin\ssh.exe"
$SCP = "C:\Program Files\Git\usr\bin\scp.exe"

# 1. Prepare a clean staging directory on the VPS
& $SSH -i $KEY ubuntu@51.89.167.41 "rm -rf /tmp/oddtuple_release && mkdir -p /tmp/oddtuple_release"

# 2. Upload only the production site files
& $SCP -i $KEY -r index.html style.css privacy.css main.js privacy.js assets games ubuntu@51.89.167.41:/tmp/oddtuple_release/

# 3. Swap into /var/www/oddtuple with clean permissions
& $SSH -i $KEY ubuntu@51.89.167.41 "chmod -R a+rX /tmp/oddtuple_release && rm -rf /var/www/oddtuple/* && cp -a /tmp/oddtuple_release/. /var/www/oddtuple/ && rm -rf /tmp/oddtuple_release"
```

#### Option B — `rsync` (macOS / Linux / WSL / Git Bash)

```bash
rsync -avz --delete \
  -e "ssh -i ~/.ssh/oddtuple_deploy_ed25519" \
  index.html style.css privacy.css main.js privacy.js assets games \
  ubuntu@51.89.167.41:/var/www/oddtuple/

ssh -i ~/.ssh/oddtuple_deploy_ed25519 ubuntu@51.89.167.41 "chmod -R a+rX /var/www/oddtuple"
```

No web server restart is needed when updating static files.

### 3. Verify the Live Release

```powershell
Invoke-WebRequest -Uri https://oddtuple.com/ -Method Head -UseBasicParsing | Select-Object StatusCode, StatusDescription
```

If you changed CSS, JS, or image files and Cloudflare serves a cached copy, purge cache in **Cloudflare Dashboard → `oddtuple.com` → Caching → Configuration → Purge Everything**.

## Server Configuration Reference

### Caddy (`/etc/caddy/Caddyfile`)

```caddyfile
www.oddtuple.com {
	redir https://oddtuple.com{uri} permanent
}

oddtuple.com {
	root * /var/www/oddtuple
	encode zstd gzip
	file_server
	header {
		X-Content-Type-Options "nosniff"
		X-Frame-Options "SAMEORIGIN"
		Referrer-Policy "strict-origin-when-cross-origin"
	}
}
```

### Useful Server Commands

```bash
# Connect to VPS
ssh -i ~/.ssh/oddtuple_deploy_ed25519 ubuntu@51.89.167.41

# Validate and reload Caddy after editing /etc/caddy/Caddyfile
sudo caddy validate --config /etc/caddy/Caddyfile
sudo systemctl reload caddy

# Check Caddy status and recent TLS/HTTP logs
sudo systemctl status caddy --no-pager
sudo journalctl -u caddy -n 50 --no-pager
```

### SSH Hardening

Password authentication is disabled in `/etc/ssh/sshd_config.d/01-disable-password-auth.conf` (`PubkeyAuthentication yes`, `PasswordAuthentication no`, `KbdInteractiveAuthentication no`) and `/etc/ssh/sshd_config.d/50-cloud-init.conf`. Only authorized SSH keys in `/home/ubuntu/.ssh/authorized_keys` can log in.

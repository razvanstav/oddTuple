<p align="center">
  <img src="assets/logos/oddtuple_x_banner.png" alt="Odd Tuple Banner" width="750" />
</p>

# Odd Tuple

Indie game studio.

## Website

Run `npm start` with Node.js to preview the site at [127.0.0.1:4173](http://127.0.0.1:4173/). No install or build step is needed. Opening `index.html` directly also works for an offline preview.

The [Projects section](http://127.0.0.1:4173/#proiecte) features Dust to Watts. Use the thumbnails, arrow keys or a swipe to change pictures. Select the large picture to expand it. The trailer loads on demand in the selected language, with matching subtitles. Use the local server for video seeking and subtitles.

To add another project, duplicate the `.project` article in `index.html`. Give the article and heading unique IDs, update `aria-labelledby` and edit the Romanian text and English `data-en` attributes.

- Set the main image in `.enlarge` to match the first thumbnail. Each `.filmstrip` button links to a large image with `data-full`. Its child image supplies a small preview and bilingual captions via `alt` and `data-en-alt`.
- The optional trailer button uses `data-trailer` as a filename prefix for matching `-ro.mp4`, `-en.mp4`, `-ro.vtt` and `-en.vtt` files in `assets/`. Change `data-trailer-version` when replacing the videos so browsers fetch the new cuts.

The [browser demos](http://127.0.0.1:4173/#jocuri) are small, standalone examples for the website. Use Space, the up arrow or a tap to jump in Ember Run or switch orbits in Orbit Shift. Press P to pause or resume.

### Deployment

- **Live URL:** https://oddtuple.com (`www.oddtuple.com` redirects to apex)
- **VPS Host:** `51.89.167.41` (`ubuntu`, SSH key-only auth)
- **Web Server:** Caddy (`/etc/caddy/Caddyfile`, automatic Let's Encrypt HTTPS) serving `/var/www/oddtuple`
- **Full Guide & Redeploy Steps:** See [DEPLOYMENT.md](DEPLOYMENT.md)

### Publishing checklist

- Keep the legal name in the `index.html` footer in sync with the Steamworks entry in `ACCOUNTS.md`. The legal notices reuse it. Check the [registration details and registered office](https://firme.deev.ro/blockchain-locksmiths-srl-49108693) in `privacy.js` in both languages.
- Review the studio story, privacy notice, providers, retention periods and terms before publishing.
- Serve `index.html`, `style.css`, `privacy.css`, `main.js`, `privacy.js`, `assets/` and `games/` together over HTTPS. Set an absolute `og:image` URL for the final domain.
- Serve MP4 video with byte-range support and WebVTT subtitles as `text/vtt`. Both trailer cuts are 720p web exports of the studio's 90-second trailers, “La șase” and “At Six”.
- Verify the [ANPC consumer link](https://www.anpc.ro/), [SAL artwork](https://www.anpc.ro/sal) and [SAL destination](https://reclamatiisal.anpc.ro/). The footer uses ANPC’s own online pictogram at 250 × 50 CSS pixels.
- Check the consent choices in a clean browser. The first-party cookie `ot_consent` remembers the choice for 180 days. Language and high scores are stored locally only with permission. In a file preview, the choice itself uses local storage. All fonts, games and images are served locally.

The Sora and Press Start 2P font licences are in [assets/fonts](assets/fonts/).

## Official Accounts

- **X (Twitter):** https://x.com/oddtuple
- **YouTube:** https://www.youtube.com/@OddTuple
- **TikTok** — [@odd.tuple.games](https://www.tiktok.com/@odd.tuple.games)
- **Reddit:** https://www.reddit.com/user/OddTuple/
- **Twitch:** https://www.twitch.tv/oddtuple
- **IGDB:** https://www.igdb.com/ *(logged in via Twitch `oddtuple`)*
- **Game Jolt:** https://gamejolt.com/@oddtuple
- **GamesPress:** https://www.gamespress.com/ *(account `oddtuple`)*
- **Full Accounts Registry:** See [ACCOUNTS.md](ACCOUNTS.md)

## Brand Assets

Profile images and logos are in [`assets/logos/`](assets/logos/). The [TikTok kit](social/tiktok/README.md) includes Romanian and English teasers, photo carousels, captions and original artwork.

| Platform | Asset | Dimensions |
| :--- | :--- | :--- |
| Brand Spec | `Logos_info.jpeg` | Reference sheet |
| X (Twitter) | `oddtuple_x_avatar.png` | `400×400` |
| X (Twitter) | `oddtuple_x_banner.png` | `1500×500` |
| Reddit | `oddtuple_reddit_avatar.png` | `256×256` |
| Reddit | `oddtuple_reddit_banner.png` | `1920×384` |
| YouTube | `oddtuple_yt_avatar.png` | `800×800` |
| YouTube | `oddtuple_yt_banner.png` | `2560×1440` |
| YouTube | `oddtuple_yt_watermark.png` | `150×150` (transparent) |
| YouTube | `oddtuple_yt_watermark_solid.png` | `150×150` (solid `#0D111C`) |
| TikTok | `oddtuple_tiktok_avatar.png` | `1080×1080` (solid `#0D111C`) |
| TikTok | `oddtuple_tiktok_watermark.png` | `900×526` (transparent) |
| TikTok | `oddtuple_tiktok_mark.svg` | Scalable social icon |

### Color Palette

- **Obsidian Navy:** `#0D111C`
- **Coral Orange:** `#FF5A36`
- **Electric Cyan:** `#00E5FF`
- **Arcade White:** `#F4F6FA`

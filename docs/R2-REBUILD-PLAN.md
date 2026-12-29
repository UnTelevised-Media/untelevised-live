# R2 rebuild plan: untelevised.live

Checked December 29, 2026, from the code and the live site.

## Read this first: the videos still exist

The production bucket was still working when checked. All 280 library videos (87.7 GB) and the standby loop answered at their public addresses, and the live site was still listing them.

The bucket lives in the Cloudflare account whose ID starts with `b2b6ee47`, together with the site's Pages project, database and KV. The keys in the local env files now belong to that account, and a read-only check on December 29, 2026 confirmed they can see the bucket.

There is a second Cloudflare account, starting `3573266b`. It has no R2 buckets, so an empty R2 page there doesn't mean the files are gone. Check which account you are in first. **Copy the files before changing anything in billing or R2.** If the bill on the first account has lapsed, they could still be removed.

## Buckets

| Bucket | Used by | Status |
| --- | --- | --- |
| `untelevised-live` | The whole site, through the `STORAGE` binding in `wrangler.toml` | Working |
| `untelevised-live-preview` | Only created by `scripts/setup-cloudflare.*`. No binding uses it | Optional, skip it |

"Music Videos", "Documentaries" and "Trouble" look like buckets in the admin area, but they are folders inside `untelevised-live`.

## What the bucket holds, and what breaks without it

| Folder or file | Contents | What breaks |
| --- | --- | --- |
| `Music Videos/` | 236 files, 18.0 GB | RMTV music video mode, the music video list and its admin library |
| `Documentaries/` | 21 files, 38.9 GB | Scheduled documentaries, the documentary list and its admin library |
| `Trouble/` | 23 files, 30.8 GB | Trouble footage list and its admin library |
| `Static-Loop.mp4` | Standby loop, in the top level | The offline screen. There is no copy in the site itself |
| `avatars/<user id>/` | Profile pictures. Count unknown | Profile pictures. The database stores full web addresses, so they also break if the public address changes |
| `uploads/<date>/` | General uploads, if any. Count unknown | Files sent through `/api/storage/upload` |

If the bucket is missing, the admin media stats, file browser and all uploads fail too. Live streams from YouTube, Twitch and others, chat, accounts and the schedule don't use R2.

File names matter. Artist, title, year and director are read from them, and the RMTV playlist and schedule store the exact names. Restore every file with the same folder, spelling and capitals.

## Step 1. Copy the files somewhere safe

1. Sign in to the account starting `b2b6ee47`. Check Billing, then R2, and confirm `untelevised-live` is listed.
2. Create an R2 token there with **Object Read only** access to that bucket.
3. Install [rclone](https://rclone.org/install/) 1.59 or later and add a remote named `utl-old`: type S3, provider Cloudflare, endpoint `https://<account id>.r2.cloudflarestorage.com`.
4. Copy everything, then compare. This needs about 90 GB free:

   ```sh
   rclone copy utl-old:untelevised-live "R:/r2-backup/untelevised-live" -M --progress
   rclone check utl-old:untelevised-live "R:/r2-backup/untelevised-live"
   ```

If you can't sign in to that account, the 280 videos and `Static-Loop.mp4` can still be downloaded from their public addresses while they work. The list of names is saved in `C:\Users\Digital Alchemyst\repo-backups\untelevised-live-2026-12-28\r2-catalogue`. It doesn't include avatars or uploads.

## Step 2. Choose the account

**Recommended: stay on the first account.** Fix its billing and keep the bucket. Pages, the D1 database (users and chat), KV and the bucket are already connected there. If the bucket is healthy, skip to step 5.

**Moving to the second account** is a full site move. A Pages project can only bind to a bucket in its own account, so Pages, D1, KV and the domain would have to move as well.

Storage beyond the free 10 GB costs $0.015 per GB each month, so about $1.17 a month for these files. If you subscribe or re-subscribe on or after January 1, 2027, it is $0.0185, about $1.44. Downloads are free.

## Step 3. Create the bucket (only if it is really gone)

Run these signed in to the account that hosts the site:

```sh
pnpm exec wrangler login
pnpm exec wrangler r2 bucket create untelevised-live
```

Keep the same name, and `wrangler.toml` needs no change:

```toml
[[r2_buckets]]
binding = "STORAGE"
bucket_name = "untelevised-live"
```

## Step 4. Restore the files

```sh
rclone copy "R:/r2-backup/untelevised-live" utl-new:untelevised-live -M --progress
rclone check "R:/r2-backup/untelevised-live" utl-new:untelevised-live
```

- `utl-new` is a second rclone remote with an **Object Read & Write** token for the new bucket.
- `-M` keeps file details such as video length, which the admin stats use.
- Use rclone, not the dashboard or `wrangler r2 object put`. The documentaries are too large for those.

## Step 5. Public access

Use a custom domain. Cloudflare says `r2.dev` addresses are rate-limited and meant for development only.

1. In R2, open the bucket, then Settings, then Custom Domains, and add `media.untelevised.live`. The domain must be in the same account as the bucket.
2. Wait for it to show as active, then open `https://media.untelevised.live/Static-Loop.mp4`.
3. Leave the current `r2.dev` address on until step 7 is done, because saved avatar addresses may use it.

## Step 6. CORS

Normal video playback doesn't need CORS, and uploads go through the site rather than straight to R2. The bucket sends no CORS header today, and playback requests still work. Add this only if browser code needs to read the files directly.

`cors.json`:

```json
{
  "rules": [
    {
      "allowed": {
        "origins": ["https://untelevised.live", "http://localhost:3000"],
        "methods": ["GET", "HEAD"],
        "headers": ["Range"]
      },
      "exposeHeaders": ["Content-Length", "Content-Range", "Accept-Ranges", "ETag"],
      "maxAgeSeconds": 3600
    }
  ]
}
```

```sh
pnpm exec wrangler r2 bucket cors set untelevised-live --file cors.json
```

## Step 7. Tokens and settings

The local env files, `wrangler.toml` and `.github/workflows/preview.yml` (on the `security/lock-down-apis` branch) now all use the working `pub-…r2.dev` address. Change them together when the custom domain from step 5 is ready.

| Where | Setting | Value |
| --- | --- | --- |
| `wrangler.toml`, `[vars]` | `R2_PUBLIC_URL`, `NEXT_PUBLIC_R2_PUBLIC_URL` | `https://media.untelevised.live` |
| `.github/workflows/preview.yml` | `NEXT_PUBLIC_R2_PUBLIC_URL` | Same |
| `.env.local`, `.env.production` | `R2_PUBLIC_URL`, `NEXT_PUBLIC_R2_PUBLIC_URL` | Same |
| `.env.local`, `.env.production` | `R2_ENDPOINT` | `https://<account id>.r2.cloudflarestorage.com`, with no bucket name on the end |
| `.env.local`, `.env.production` | `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_TOKEN_VALUE` | A token for this bucket, from the account that holds it |
| GitHub, Settings, Secrets, Actions | `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` | A token with Pages edit rights, from the account that hosts the site |

- The live site reaches R2 through the `STORAGE` binding, so it needs no R2 keys. They are only for local tools.
- The site runs on Cloudflare Pages, so nothing needs adding in Vercel for it.
- Several files under `functions/api/`, plus `src/components/video/DocumentaryPlayer.tsx`, contain the `pub-…r2.dev` address as a fallback. Update it if you turn that address off.
- If the public address changes, update saved avatars in D1. Look first, then change:

  ```sh
  pnpm exec wrangler d1 execute untelevised-live-db --remote --command "SELECT COUNT(*) FROM users WHERE avatar LIKE 'https://pub-%.r2.dev/%'"
  ```

## Step 8. Deploy and check

Finish the private security fixes for the admin and storage APIs before announcing anything. Then push to `main`, which builds and deploys, and check:

- [ ] `/api/music-videos` lists 236, `/api/documentaries` 21, `/api/trouble` 23
- [ ] One video from each library plays, and skipping ahead works
- [ ] RMTV starts and moves to the next video
- [ ] A scheduled documentary plays
- [ ] The offline loop plays when nothing is live
- [ ] A test upload and delete work from the admin library
- [ ] A profile picture uploads and shows

If RMTV points at missing files, stop and start it in the admin area to rebuild its playlist.

## Step 9. Stop it happening again

- Add a backup payment method and a billing notification in Cloudflare.
- Keep the copy from step 1 and refresh it after adding videos.

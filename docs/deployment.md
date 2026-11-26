# Deployment

## Hosted game

Production runs at [The Runed Deep 2](https://dev.jdayers.com/rd2/). The webserver serves the game and stores paired campaigns independently of the Mac.

1. Run `npm ci`, `npm run check`, and `npm run build:hosted`. Stage the contents of `dist/` and `deploy/cloud-save.php` together. PHP 8.1+ is required. The endpoint expects its install directory two levels below the hosting account home.
2. For each new shared campaign, generate 32 random bytes encoded as 64 lowercase hex characters. Provision a private directory under `~/.rd2-campaigns/` named with the SHA-256 hex digest of that token string. Give the hosting PHP user access and set private directories to mode 0700. An empty directory starts a fresh campaign. Open the game with `#pair=TOKEN` once per browser. Keep the link private.
3. For updates, back up the current release and campaign files outside the document root. Install new assets first, then the PHP handler and HTML entry point. Retain the previous hashed assets for open tabs. Keep campaigns and keys out of the build.
4. Load the HTTPS URL in a fresh phone-sized browser. Create a hero with a disposable paired campaign. Open that pairing link in a second fresh browser and verify the saved hero resumes. Confirm an unpaired API request receives 403.
5. To roll back the application, restore the previous entry point, handler and assets together. Preserve current campaign data and check save compatibility on a copy before reverting any data.

## Optional Mac launcher

### Rehearse the candidate

1. Record the candidate commit and the commit of the version currently serving players. Keep the current release directory available for rollback.
2. In a separate checkout of the candidate, use Node 22.12 or later in the Node 22 line, run `npm ci`, then `npm run check`. Confirm GitHub's Check game workflow passed for the same commit.
3. Start a disposable campaign on a separate port from that checkout:

   ```sh
   RUNED_SAVE_DIR="$(mktemp -d)" RUNED_PORT=4330 node scripts/play.mjs --phone --open
   ```

4. Pair a phone on the same trusted Wi-Fi. Create a hero, enter the mine, inspect a drop, and return to town. Check that a workbench item stays in the pack after forging. On the second device, reload and confirm the hero, gear and location match. Switch back and verify the new turn is retained.
5. Rehearse an upgrade against a private copy of the previous campaign in a separate save directory. Check both occupied hero slots, the shared chest, and the deepest unlocked Rift tier where present. Stop the rehearsal server after the checks.

### Switch the personal campaign

1. Finish a turn and let saving complete. Close the game tabs on both devices, then stop the current launcher.
2. Back up the whole `~/Library/Application Support/The Runed Deep 2/First Descent/` directory privately, including `campaign.json` and `pairing-key`. Verify the copied files match their originals. That key grants access to the campaign.
3. From the verified release checkout, run `node scripts/play.mjs --phone --open` with the normal save directory and port 4320. Keeping the existing key allows paired devices to reconnect.
4. On the Mac, check the expected hero, location and gear before making a move. Make one move, let it save, and reopen the phone session. Confirm the phone sees that move and the new menus. Record the deployed commit and backup location.

### Rollback

If either device opens a blank campaign, gear is missing, or a turn fails to sync, close both sessions and stop the launcher. Preserve a separate copy of the post-release save. Restore the pre-release backup and restart the previous release on the same port. Confirm a saved turn synchronizes between the two devices. Restoring the backup rolls progress back to the switch point.

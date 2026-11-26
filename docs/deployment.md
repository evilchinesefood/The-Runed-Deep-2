# Deployment plan

## First release target

Use the existing Mac launcher on trusted Wi-Fi for the first personal release. It already serves the game and lets the phone and desktop take turns on one campaign. Publishing to GitHub runs the Check game workflow. Starting the launcher from a verified revision is the deployment step.

## Rehearse the candidate

1. Record the candidate commit and the commit of the version currently serving players. Keep the current release directory available for rollback.
2. In a separate checkout of the candidate, use Node 22.12 or later in the Node 22 line, run `npm ci`, then `npm run check`. Confirm GitHub's Check game workflow passed for the same commit.
3. Start a disposable campaign on a separate port from that checkout:

   ```sh
   RUNED_SAVE_DIR="$(mktemp -d)" RUNED_PORT=4330 node scripts/play.mjs --phone --open
   ```

4. Pair a phone on the same trusted Wi-Fi. Create a hero, enter the mine, inspect a drop, and return to town. Check that a workbench item stays in the pack after forging. On the second device, reload and confirm the hero, gear and location match. Switch back and verify the new turn is retained.
5. Rehearse an upgrade against a private copy of the previous campaign in a separate save directory. Check both occupied hero slots, the shared chest, and the deepest unlocked Rift tier where present. Stop the rehearsal server after the checks.

## Switch the personal campaign

1. Finish a turn and let saving complete. Close the game tabs on both devices, then stop the current launcher.
2. Back up the whole `~/Library/Application Support/The Runed Deep 2/First Descent/` directory privately, including `campaign.json` and `pairing-key`. Verify the copied files match their originals. That key grants access to the campaign.
3. From the verified release checkout, run `node scripts/play.mjs --phone --open` with the normal save directory and port 4320. Keeping the existing key allows paired devices to reconnect.
4. On the Mac, check the expected hero, location and gear before making a move. Make one move, let it save, and reopen the phone session. Confirm the phone sees that move and the new menus. Record the deployed commit and backup location.

## Rollback

If either device opens a blank campaign, gear is missing, or a turn fails to sync, close both sessions and stop the launcher. Preserve a separate copy of the post-release save. Restore the pre-release backup and restart the previous release on the same port. Confirm a saved turn synchronizes between the two devices. Restoring the backup rolls progress back to the switch point.

## Optional web release

For a link-playable edition with independent browser saves, publish the contents of the verified `dist/` to a dedicated HTTPS path such as `/rd2/`. Keep the original Rune Deep at `/rd/`. Stage the build in a versioned directory, check the page and assets under the actual URL prefix, then switch the published path. Roll back by pointing it to the prior build. Keep the same public origin for returning browser saves.

Shared saves over the internet need a separate hosting decision. The current paired server is a trusted-LAN service with root-level `/session/save` and `/session/link` routes. An internet-hosted release would need private access, HTTPS, persistent save storage, a tested backup/restore path, and routing for those endpoints. A static upload alone provides browser-local saves.

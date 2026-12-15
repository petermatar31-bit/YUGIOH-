# Online Player Accounts — Version 12.23

## Scope
This update adds email/password account registration and login to the existing game launcher. It does not replace the game, rebuild the 12.20 game page, or enable live multiplayer.

## Protected project
- Repository: petermatar31-bit/YUGIOH-
- Working branch: YUGIOH-REALISTIC-DUEL
- Existing game page remains YUGIOH_REALISTIC_DUEL_12_20.html.
- Protected baseline 12.9 is not modified.
- New launcher: YUGIOH_REALISTIC_DUEL_12_23.html.

## Supabase
- Project: YUGIOH-REALISTIC-DUEL
- Project ref: qvoypeqhowhnknleancs
- Region: eu-central-1
- Auth uses the public publishable key in the browser. No service-role key is included in game files.
- player_profiles stores the auth user ID, unique player tag and display name.
- game_saves stores per-user save slots as JSONB.
- Row Level Security is enabled. Policies restrict profile and save access to the authenticated owner.
- A database trigger creates a profile when an auth user is created.
- add_updated_at_triggers updates profile/save timestamps on database updates.

## In-game behavior
- The existing Ranked Duel menu entry opens the Player Account screen.
- Players can create an account with email, password and display name, or log in.
- Email confirmation is handled according to the Supabase project's Auth settings.
- Signed-in players can view their unique player tag and update their display name.
- Players can explicitly upload the current local campaign save or restore the cloud save.
- After the first upload/restore choice, local campaign saves automatically upload after a short debounce.
- If the cloud save is newer than this device's last sync, automatic upload pauses to avoid silently overwriting another device's progress.
- Before restoring, the current local save is backed up in localStorage under a timestamped backup key.
- Live ranked matchmaking is not enabled.

## Test checklist
1. Open the 12.23 launcher from the GitHub Pages site with sibling assets available.
2. Select the existing Ranked Duel menu entry.
3. Create a test account with an email address that can receive confirmation mail.
4. Confirm the email if Supabase requests it, then log in.
5. Verify a PLY-... player tag appears.
6. Change the display name and confirm it persists after reopening the account screen.
7. Log out and verify the login screen returns.
8. Do not treat account creation as a successful online duel or cloud-save test.

## Remaining work
- Verify the account flow in a real browser and on Android.
- Verify the manual upload/restore and automatic sync flow in a real browser and on Android.
- Test recovery on a second device, including the newer-cloud-save conflict path.
- Only after save sync is verified, design authoritative multiplayer separately.


## Validation recorded
- GitHub Actions core test workflow completed successfully for commit 258aaaca084f8838ae82facbf721fd192a5dbca4. This includes node --check on player-account.js and the existing npm test suite.
- GitHub Pages artifact build completed successfully, but the deploy job failed. The deployment logs were not retrievable from the connected GitHub endpoint, so no live test URL is claimed.
- No real account has been registered and no Android browser test has been performed yet.


## Cloud-save implementation notes
- Local campaign save key: yrd_campaign_v32.
- Cloud slot: main.
- Uploads write the existing campaign JSON to public.game_saves.save_data for the signed-in user.
- The first sync is deliberately user-selected; the game does not guess whether local or cloud progress should win.
- Later local saves trigger automatic uploads only after the user has selected an initial upload or restore.
- A newer remote updated_at value pauses automatic upload. The player must explicitly restore the cloud copy or confirm replacing it with this device's copy.
- Restores preserve a local backup before replacing the active campaign key.

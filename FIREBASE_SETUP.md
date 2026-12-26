# Personal Website Firebase and Cloudinary

## Shared Firebase project

All three content pages now use one active Firebase project:

- Project: `story-of-shutterbug`
- Administrator UID: `tKMN9HAadZXu92p3xxvRbzdjpYj2`
- Sign-in provider: Email/Password
- Shared authentication module: `shared-admin.js`
- Session persistence: Firebase browser-local persistence

Admin access is based only on the exact Firebase UID. Press **Ctrl+M** (or **Cmd+M** on macOS) on any of the three content pages to open the private login. After authentication, the active page opens its own upload/editor dashboard. The same browser-local Firebase session is shared across all three pages. A hidden `?admin` URL remains available as a fallback entry. The dashboard's Log out button ends the Firebase session. Visitors see the content without admin/login controls.

## Page and collection map

| Page | Collections in `story-of-shutterbug` |
|---|---|
| Story of a Shutterbug | `media` |
| Poetry | `poems`, `poetryMedia`, `poetryAudioChunks` (legacy playback) |
| Life of an Earthian | `entries`, `section_meta`, `archiveMedia` |

The shared helper is used by all three pages. The archive uses a separate `archiveMedia` collection so it does not collide with Art's `media` documents.

## Existing content migration

- Poetry copies `poems`, `poetryMedia`, and `poetryAudioChunks` from the previous `sudip-in-words` project into the shared project when the admin first signs in. It keeps a read-only connection to the old project for the import and fallback playback.
- Life of an Earthian copies `entries`, `section_meta`, and old `media` documents from `life-of-an-earthian` into `entries`, `section_meta`, and `archiveMedia` in the shared project on the first admin sign-in. Existing IDs are retained and already-copied documents are skipped. The old project is used only as a read-only migration source.
- Local browser archive migration remains available for older entries stored in IndexedDB/localStorage, but Firestore is the continuing source of truth.

## Firestore rules

The root `firestore.rules` contains the rules for all three pages. Public reads are allowed for the published page content; writes and deletes require the configured administrator UID. Unlisted collections are denied.

After changing the rules, publish the complete root `firestore.rules` file in Firebase Console → `story-of-shutterbug` → Firestore Database → Rules.

The deploy config is `firebase.story-of-shutterbug.json`. With Firebase CLI installed and authenticated:

```bash
firebase deploy --only firestore --project story-of-shutterbug --config firebase.story-of-shutterbug.json
```

## Cloudinary media

- Cloud name: `wv41qjvs`
- Current unsigned upload preset: `story_of_shutterbug_upload`
- Art photos/videos, Poetry audio, and Autobiography archive photos upload to Cloudinary.
- Firestore stores text, metadata and Cloudinary URLs. New media binaries are not uploaded to Firebase Storage.

### Unsigned preset risk and signed upload option

An unsigned preset can be called directly by anyone who knows its preset name and cloud name. Firebase login and Firestore rules protect the website's metadata, but they do not prevent direct upload requests to Cloudinary.

To secure uploads, switch to a signed Cloudinary preset and route uploads through a Cloudflare Worker. Store the Cloudinary API secret only as a Worker secret. The Worker must verify the Firebase ID token (signature, issuer, audience, expiry) and the exact admin UID before generating the Cloudinary signature. The API secret must never be included in HTML or browser JavaScript. Use equivalent server-side UID checks for deletion requests.

## Story of a Shutterbug slideshow

The gallery supports an admin-managed slideshow configuration:

- gallery_settings/shutterbug_slideshow stores the selected transition (fade, slide, zoom, blur or kenburns), a 3- or 4-second interval and the selected soundtrack.
- slideshow_music stores uploaded soundtrack metadata and public Cloudinary audio delivery URLs.
- Music binaries are uploaded to Cloudinary as video-resource audio assets. Firestore writes remain restricted to the configured administrator UID.
- Visitors can open a photo and use the slideshow play/pause control. The saved transition, interval and soundtrack are applied automatically.

Important: publish the updated root firestore.rules file before using the new settings. The rules allow public read access only to the slideshow settings document and music-library metadata; all writes remain administrator-only.

With Firebase CLI installed and authenticated, deploy:

firebase deploy --only firestore --project story-of-shutterbug --config firebase.story-of-shutterbug.json

## Visitor/admin test

1. Admin opens each page with `?admin` and signs in using the Email/Password credentials whose UID matches the configured value.
2. Confirm the dashboard opens and upload/edit/delete actions work.
3. Refresh each page and confirm Firebase restores the session.
4. Use Log out; admin controls should disappear.
5. Open the page in a private/incognito window; visitors should see published content but no Admin, Upload, or login button.

# Personal Website Firebase and Cloudinary

## Shared project

The three pages are being moved to one Firebase project:

- Firebase project: `story-of-shutterbug`
- Admin UID: `tKMN9HAadZXu92p3xxvRbzdjpYj2`
- Admin sign-in: Email/Password
- Shared browser login code: `shared-admin.js`
- Persistence: Firebase browser-local persistence

The hidden admin entry is `?admin` on each page. Once signed in on this device, Firebase restores the session on the other migrated pages. The dashboard opens automatically for the configured UID. Use the dashboard's Log out button to end the session.

## Current migration status

- `art.html`: migrated to the shared Firebase project and UID-based access.
- `poetry.html`: migrated to the shared Firebase project and UID-based access.
- `autobiography.html`: next page to migrate.

Poetry performs a one-time, idempotent copy of `poems`, `poetryMedia`, and `poetryAudioChunks` from the previous `sudip-in-words` project into `story-of-shutterbug`. The old project is used only as a read-only migration source. New poems and metadata are written to the shared project.

## Firestore collections

- Art: `media`
- Poetry: `poems`, `poetryMedia`, `poetryAudioChunks` (legacy audio compatibility)

The root `firestore.rules` file makes published Art and Poetry content public to read, and restricts create, update, and delete operations to the configured administrator UID. Other collections are denied until their page migration is complete.

Publish the root rules to the `story-of-shutterbug` Firebase project after each rules change.

## Cloudinary

- Cloud name: `wv41qjvs`
- Current unsigned upload preset: `story_of_shutterbug_upload`
- Art photos/videos and Poetry audio are stored in Cloudinary.
- Firebase Storage is not used for new media uploads.

An unsigned preset can be called directly by anyone who knows its name and cloud name. Firebase login and Firestore rules do not prevent direct requests to that Cloudinary endpoint. For strict upload authorization, replace the unsigned preset with signed uploads through a Cloudflare Worker. The Worker must verify the Firebase ID token and exact admin UID, keep the Cloudinary API secret in Worker secrets, and generate the upload signature server-side. Use the same UID check for any server-side deletion endpoint.

## Testing

1. Open a page with `?admin`.
2. Sign in with the Email/Password credentials belonging to the configured UID.
3. Confirm the dashboard opens.
4. Refresh the page and confirm the session is restored.
5. Use Log out and confirm all admin controls disappear.
6. In a private browser window, confirm visitors see content but no admin entry or dashboard.

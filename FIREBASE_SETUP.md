# Firebase Authentication and Cloudinary setup

The site uses three independent Firebase projects:

| Page | Firebase project |
|---|---|
| Art / Story of Shutterbug | `story-of-shutterbug` |
| Autobiography / Life of an Earthian | `life-of-an-earthian` |
| Poetry | `sudip-in-words` |

## Admin access

The sole website administrator is `sudipsubedi1024@gmail.com`. Each Firebase project has its own Authentication user. The page checks the exact email and Firebase's verified-email flag before exposing editing or upload controls.

Google sign-in is shown only inside each page's Admin login dialog. The public page does not show a Google sign-in control. Email/password login remains as a fallback.

## Media architecture

- Cloudinary cloud: `wv41qjvs`
- Unsigned upload preset: `story_of_shutterbug_upload`
- Art photos/videos, autobiography photos, and poetry audio upload to Cloudinary.
- Firestore stores gallery/archive/poem metadata and Cloudinary URLs. New media binaries are not sent to Firebase Storage.
- Existing archive entries and legacy poetry audio records remain readable.

## Cloudinary security note

The current browser uploader uses an unsigned Cloudinary preset. Firebase Authentication gates the Admin controls and Firestore rules restrict metadata changes, but an unsigned preset is not a server-side authorization boundary: anyone who discovers the preset can send uploads directly to Cloudinary. Never expose the Cloudinary API secret in browser code. Strict upload authorization requires a trusted backend that verifies the Firebase ID token and signs each Cloudinary upload.

## Firestore rules

The root `firestore.rules` file allows public gallery reads and restricts Cloudinary gallery metadata writes to the verified administrator. The archive and poetry rule files also restrict writes to the same verified administrator. Deploy each Firestore rules file to its matching Firebase project before relying on these rules in production.

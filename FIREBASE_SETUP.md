# Firebase setup for the personal archive

The site uses three independent Firebase projects:

| Page | Firebase project |
|---|---|
| Art / Story of Shutterbug | `story-of-shutterbug` |
| Autobiography / Life of an Earthian | `life-of-an-earthian` |
| Poetry | `sudip-in-words` |

## Administrator identity

The only website administrator is `sudipsubedi1024@gmail.com`.

For each Firebase project, the same email must have an enabled Firebase Authentication account and a verified email address. Firebase Auth users are project-specific, so an account in one project does not automatically exist in the other two. The browser code does not create users or set passwords.

Admin access requires both:
- The signed-in Firebase Auth email matches the allowlisted email.
- Firebase reports `email_verified == true` in the signed ID token.

Do not remove the verification condition from the client checks or the server rules.

## Billing requirement for Firebase Storage

**Important before enabling uploads:** all three projects use the newer `.firebasestorage.app` default bucket format. Cloud Storage for Firebase requires the pay-as-you-go Blaze plan; this requirement also applies to default buckets and has been in effect since February 3, 2026. The Blaze plan includes no-cost usage where eligible, but usage beyond applicable allowances can be billed. Review each project's region and usage, and set budget alerts before enabling Storage across all three projects. See the [official Firebase Storage billing FAQ](https://firebase.google.com/docs/storage/faqs-storage-changes-announced-sept-2024).

## Deploy the project-specific Security Rules

Run these commands from the repository root with the Firebase CLI authenticated to the correct Google account:

```bash
firebase deploy --only firestore,storage --project story-of-shutterbug --config firebase.story-of-shutterbug.json
firebase deploy --only firestore,storage --project life-of-an-earthian --config firebase.life-of-an-earthian.json
firebase deploy --only firestore --project sudip-in-words --config firebase.sudip-in-words.json
```

The rule files are deliberately separate because each Firebase project has its own database and Storage bucket. Deploying rules in one project does not change the other projects.

## Storage design

- Art: new photos and videos are uploaded to Firebase Storage under `gallery/{uid}/...`, with resumable progress. Images are limited to 10 MB and videos to 100 MB.
- Autobiography: new compressed photos are uploaded to Firebase Storage under `archive/{uid}/...`; the Firestore entry stores the URL and Storage path, not the image's base64 payload.
- Poetry: new audio uploads go directly to Firebase Storage under `poetry-audio/{uid}/...` with resumable progress. Legacy chunked Firestore recordings remain readable. The rules protect the `poems`, `poetryMedia`, and `poetryAudioChunks` collections and new Storage files.

Existing Cloudinary Art items and legacy Autobiography Firestore media documents remain readable. The new Art upload workflow no longer uses the public unsigned Cloudinary upload preset.

## Operational note

After deploying rules, sign in to each page using the verified administrator account for that page's Firebase project. Then test one upload, public reading in a signed-out browser session, and sign-out/lock behavior.

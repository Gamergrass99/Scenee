# Scenee — PDF Submission Portal

A public submission site. Visitors select their name, upload a PDF, and the server saves it to the configured Google Drive folder using their assigned number as the filename (for example, 1001.pdf).

## Deploy on Render

- Create a Render Web Service connected to this repository.
- Runtime: Node
- Build command: `npm install`
- Start command: `npm start`
- Add environment variables:
  - `DRIVE_FOLDER_ID`: your destination folder ID (the current folder ID is prefilled in server.js).
  - `GOOGLE_SERVICE_ACCOUNT_JSON`: the complete Google service-account JSON key as one environment-variable value.

## Google Drive setup

1. Enable Google Drive API in a Google Cloud project.
2. Create a service account and generate its JSON key.
3. Share the destination Drive folder with the service account's client_email and grant Editor access.
4. Keep the JSON key in Render environment variables only. Never commit it to GitHub or place it in browser JavaScript.

## Participant list

Edit `names.json`:

```json
[
  { "name": "Participant One", "number": "1001" },
  { "name": "Participant Two", "number": "1002" }
]
```

Use unique numbers. The current entries are placeholders; replace them before sharing the public site.

## Safeguards

- PDF-only uploads, 20 MB maximum.
- Server verifies the name/number pair against names.json.
- Existing filename for a number is not overwritten.
- Add rate limiting/CAPTCHA and an organiser-managed replacement process before public launch.

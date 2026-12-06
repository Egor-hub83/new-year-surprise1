# New Year Surprise — Realistic Customizer v4

## Files
- `index.html` — page structure and form.
- `style.css` — responsive layout and character overlays.
- `script.js` — story logic, music, hat selection, and local face processing.
- `hat-*.png` — six separate transparent knitted hat illustrations.
- `winter-*.webp` — winter backgrounds and character art.
- `pet-*.webp` — pet illustrations.
- `jingle-bells.mp3` — user-provided music.

## Face photo
When a user selects a photo, MediaPipe Face Detector is loaded in the browser and detects the face. The face is cropped into a soft oval and placed over the character's face. The photo itself is not uploaded to a server. The detector code and model are downloaded from their public CDNs; therefore, first-time face detection requires an internet connection. If the detector cannot load, the page uses a centered crop fallback and displays a status message.

This is a local face crop/overlay, not a generative face-swap or identity-transfer model. For best alignment, use a clear, front-facing photo with one face.

## Publish
Upload all files in this folder to the root of the GitHub Pages repository, keeping filenames and folder structure unchanged.

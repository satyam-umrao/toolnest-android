# ToolNest for Android

ToolNest runs on Android 10 and newer (minimum API 29, target and compile API 37). The app uses Expo SDK 58, Expo Router, Hermes and a local Android module.

For an Expo Go preview on an ADB device, run `adb reverse tcp:8081 tcp:8081` and `npx expo start --android --go --localhost --port 8081`. Leave Metro running. Expo Go uses local Expo APIs for image tools and file handling, a folder picker for export and the device's PDF viewer for reading. Text conversion in Expo Go uses a Latin font. In-app PDF rendering and single-page JPEG export require the native Toolkit module.

## Local processing

- Read PDFs one page at a time and save a JPEG of the current page.
- Merge, extract, reorder, rotate, watermark and repack unlocked PDFs. Enter page numbers in output order, for example `4, 2-1, 5`. Repacking does not resample images and only saves a smaller result.
- Create A4 PDFs from images or plain UTF-8 text. Markdown is treated as plain text.
- Rotate, flip, center crop, resize and convert still images to JPEG or PNG. The longest edge is capped before cropping. Edits create new files.
- Sample a photo and copy HEX, RGB, HSL, approximate CMYK or related HSL colors.
- Browse folders, import local copies, filter, favorite, rename, export, share and delete files. SQLite stores recent filenames, bookmarks, favorites and theme preference.
- Read plain text and Office content, preview images, browse ZIP entries and extract one entry at a time. DOCX, EPUB and PPTX previews show extracted text. XLSX shows raw sheet values. PDF export of these views preserves text only.
- Photo studio supports filters, color-based background removal, local spot repair, explicit crop and resize, palette extraction and batch edits. Unblend needs a matching aligned overlay PNG with transparency. Still GIF export uses a single frame. WebP is available in the converter.
- Print local PDFs using Android print services. Use trusted viewers, storage providers and print destinations. ToolNest cannot control what another app does with an exported file.

The Android picker supplies access to selected files only. Choose local sources for fully offline use. App-private files are removed on uninstall. Temporary input copies and renders live in the app cache until the tool closes. Settings clears leftovers. Android release builds remove internet permission and disable backup. Debug builds need Metro. Other apps, file providers, the clipboard and exported copies are outside ToolNest's control.

## Limits

PDF edits use pdf-lib on the JS thread, with 10 MB total input and 150 output pages. Merge accepts up to ten documents. Use unencrypted files and Latin text for watermarks. Editing can affect interactive forms, bookmarks and signatures. Keep originals.

Photo effects and still GIF export are limited to 960 px. Photo batches support six images. The reader caps imports at 32 MB, archive previews at 12 MB, individual document parts at 2 MB and ZIP extraction at 8 MB per entry. Large text and archive operations can still occupy the JS thread.

The native module limits other selections to 32 MB total, photo PDFs to six images and text to 128 KB or 100 pages. PDF previews render one page with a 1440 px long edge. Image conversion decodes at up to 2048 px. These limits reduce memory use. They cannot guarantee performance for every file or device.

## Development

Use Node, npm, JDK 21 and the Android SDK with API 37 installed.

```sh
npm ci
npx expo prebuild --platform android
npx expo run:android
npx expo lint
npx tsc --noEmit
npm test -- --runInBand
```

The generated Android tree is ignored. Keep configuration in app.json and offline.js, and native code in modules/toolkit. For a local release-mode test build on Windows run `cd android` then `.\gradlew.bat :app:assembleRelease`. Generated local signing is for testing only. Use production signing for distribution.

## Local APK builds

Run `npm run build:apk` from the mobile directory for all configured architectures or `npm run build:apk:arm64` for a smaller ARM64-only APK. Both run Gradle locally without EAS. The first build may download missing Gradle dependencies. If the generated Android folder is absent, run `npx expo prebuild --platform android --no-install` first.

Both commands write to `android/app/build/outputs/apk/release/app-release.apk`. The generated project uses local debug signing for testing. Direct `eas build` commands still upload source to Expo.

## Release DEX checks

After generating the Android project, run `android\gradlew.bat -p android :app:minifyReleaseWithR8` on Windows to compile the release DEX without packaging an APK. Then run `npm run check:dex`. The check reads existing build outputs, so rerun Gradle after changes.

Before uploading, run `npm run check:dex -- path/to/release.aab` on the actual production bundle. The check verifies base DEX checksums against embedded or matching local R8 metadata and requires full optimization, shrinking and obfuscation with at least 25% coverage each. The reported values are local R8 estimates. Verify the uploaded version in Play Console's App bundle explorer.

## Device checks

On API 29, 30, 31, 32, 33, 34, 35, 36 and 37, check offline startup, system back, increased font size, reduced motion, picker cancellation, corrupt documents, low storage, saved results after relaunch and explicit export. Check both gesture and three-button navigation. Measure frame times and peak memory on physical low-memory devices before setting performance targets.

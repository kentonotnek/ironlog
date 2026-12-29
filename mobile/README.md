# Android app

A Capacitor wrapper around the same `../index.html` that the website uses. There
is one copy of the app; `build-web.js` puts `shell.js` in front of its script and
writes the result to `www/`.

## Building

```
mobile/build.sh      # → mobile/dist/ironlog-debug.apk
```

Needs only Docker. The first run downloads the Android tools and takes several
minutes. To install, copy the APK to the phone and open it, or use
`adb install -r mobile/dist/ironlog-debug.apk`.

Test builds are signed with a key kept in the Docker volume `ironlog-android-key`.
Android only updates an app in place when the key matches. After switching to an
APK signed with another key (a CI build, or later the real release) the app must
be uninstalled first, **which deletes its data: save a backup from Settings first**.

## How it differs from the website

| | |
| --- | --- |
| Saved data | One file per key in the app's private folder (`FileStore.java`), replaced in one step so a crash never leaves half a file. If a file cannot be read, writing over it is refused. |
| Backups and exports | The system save dialog (phone storage, Google Drive…). A cancelled save does not count as a backup. |
| Phone backup | Android's own backup includes the saved data and nothing else (`backup_rules.xml`). |
| Back button | `handleBack()` in `index.html`: closes the pacer or settings, then returns to the Log tab, then leaves the app. |
| Screen | Stays awake while a timer runs; system bars follow the app's light or dark setting. |
| Permissions | Vibration only. The internet permission is removed on purpose. |

The page finds out it is packaged from two globals set by `shell.js`:
`IRONLOG_BACKEND` (saved data) and `IRONLOG_SHELL` (save dialog, theme). Another
wrapper can supply its own versions of the same two.

## Before publishing

- `dev.placeholder.ironlog` is a stand-in app ID. **It can never change after the
  first Play Store upload**, so set the real one (in `capacitor.config.json` and
  `android/app/build.gradle`) once the name is chosen.
- The barbell icon is a placeholder (`ic_launcher_foreground.xml`).
- There is no release signing yet.

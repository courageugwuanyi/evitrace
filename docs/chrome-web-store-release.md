# Chrome Web Store release notes

Store listing: https://chromewebstore.google.com/detail/evitrace/gfkngeckhhknpdmnllbjealhhnmgodmj

## 1.0.6 (pending upload)

Includes everything in 1.0.5, plus the updated store summary and `www.getevitrace.com` host permissions.

### What's new (paste into Developer Dashboard)

```text
Updated Evitrace logo and store listing. The popup now stays signed in when you are signed in on the web app at getevitrace.com, and reminders follow your time zone setting.
```

### Build and upload

```bash
bun run build:ext:prod
cd dist-ext && zip -r ../evitrace-extension-1.0.6.zip . && cd ..
```

Upload `evitrace-extension-1.0.6.zip`, then on **Store listing** replace the store icon with `public/icons/icon128.png` and swap any screenshots or promo tiles that show the old logo.

## 1.0.5 (superseded by 1.0.6)

Includes everything in 1.0.4.

### What's new (paste into Developer Dashboard)

```text
New Evitrace logo across the toolbar, popup and reminders. The popup now stays signed in when you are signed in on the web app, and reminders follow your time zone setting.
```

### Build and upload

```bash
bun run build:ext:prod
cd dist-ext && zip -r ../evitrace-extension-1.0.5.zip . && cd ..
```

Upload `evitrace-extension-1.0.5.zip`, then on **Store listing** replace the store icon with `public/icons/icon128.png` and swap any screenshots or promo tiles that show the old logo.

## 1.0.4 (replaced by 1.0.5 if not already uploaded)

### What's new (paste into Developer Dashboard)

```text
Fixes sign-in: the popup now stays signed in when you are signed in on the web app. Reminder scheduling also matches the web app's time zone setting (for example New York, London, Los Angeles), so reminders fire at the right local time instead of defaulting to UTC.
```

### Build and upload

```bash
bun run build:ext
cd dist-ext && zip -r ../evitrace-extension-1.0.4.zip . && cd ..
```

1. Open [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole)
2. Open **Evitrace** → **Package** → **Upload new package**
3. Select `evitrace-extension-1.0.4.zip`

## 1.0.3 (uploaded)

### What's new (paste into Developer Dashboard)

```text
Points capture, sync, and deep links at getevitrace.com after the custom domain cutover. Still works with the previous Vercel app URL during transition.
```
4. Paste the What's new text above
5. If asked about host permissions, note both `getevitrace.com` and `evitrace.vercel.app` for web-app sync during domain migration
6. Submit for review

### After approval

- Spot-check: open the extension → Log Evidence / capture → lands on `https://getevitrace.com`
- Confirm session sync still works with a signed-in `getevitrace.com` tab

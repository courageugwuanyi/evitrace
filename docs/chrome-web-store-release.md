# Chrome Web Store release notes

Store listing: https://chromewebstore.google.com/detail/evitrace/gfkngeckhhknpdmnllbjealhhnmgodmj

## 1.0.3 (pending upload)

### What's new (paste into Developer Dashboard)

```text
Points capture, sync, and deep links at getevitrace.com after the custom domain cutover. Still works with the previous Vercel app URL during transition.
```

### Build and upload

```bash
bun run build:ext
cd dist-ext && zip -r ../evitrace-extension-1.0.3.zip . && cd ..
```

1. Open [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole)
2. Open **Evitrace** → **Package** → **Upload new package**
3. Select `evitrace-extension-1.0.3.zip`
4. Paste the What's new text above
5. If asked about host permissions, note both `getevitrace.com` and `evitrace.vercel.app` for web-app sync during domain migration
6. Submit for review

### After approval

- Spot-check: open the extension → Log Evidence / capture → lands on `https://getevitrace.com`
- Confirm session sync still works with a signed-in `getevitrace.com` tab

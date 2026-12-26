# Static deployment

Use the repository root as the build directory. Install with `npm ci`, build with
`npm run build` and publish only `dist/`. Vite builds the files. A static host
serves them. The preview server is for local verification.

## Release checklist

1. Confirm the client ID, product prices, currency, variants, availability,
   allergen information, fulfilment options and dates with the bakery. Check
   social links and replace generic profile URLs before publishing.
2. Follow [WhatsApp setup](CLIENT_ONBOARDING.md#10-enable-whatsapp-click-to-chat).
   Confirm the recipient and demo mode. The number is public. Keep API keys
   and other secrets out of the client configuration.
3. Use a fresh PowerShell session with installed Chrome or Chromium. For Butter
   & Bloom run the following from the repository root.

   ```powershell
   $env:VITE_BAKERY_ID = 'butter-bloom'
   $env:PLAYWRIGHT_CHANNEL = 'chrome'
   npm ci
   npm run typecheck
   npm run lint
   npm test
   npm run build
   npm run preview
   ```

4. Stop if a check fails. Use the printed preview address to inspect the homepage,
   carousel, scrapbook, cake gallery, pickup and delivery forms on mobile and
   desktop. Check WhatsApp links without sending messages. For a new bakery,
   adapt the default bakery test expectations and verify its own asset set.
5. Set the same client ID in the host's build environment. Deploy only the
   freshly generated `dist/`. Exclude `dist-fixtures/`, original assets, source,
   tests and review material. Verify the published URL and its metadata.
   Keep the previous release available for rollback.

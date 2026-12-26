# Integration security rollout

Run `npm run test:integration-security` and `npm run build` before release. The regression suite runs the actual migrations in a disposable Postgres instance with synthetic accounts. Run the Webflow bundle task and Chrome packaging task whenever either extension's inputs change.

## Before production

1. Verify the deployment uses a patched Next.js release. Apply the Supabase migrations in order in staging and verify the API-facing role grants there. Release the client updates that use the separate approval code, especially Raycast, Penpot, and Obsidian, with the backend cutover. Older versions of these clients construct legacy approval links and need an update to reconnect.
2. Verify fresh pairing, expiry, duplicate approval, sign-out, and account-side disconnection in the installed clients. Legacy links stop redeeming after the cutover. Device sessions expire no later than 30 days after creation.
3. In Canva, verify authorization, token refresh, retry after a storage failure, and app removal. Test two independent connections to the same account so revoking one connection leaves the other active.
4. Use the same Webflow bundle in Designer and on the website. Verify its download hash. Check that public archives exclude review source maps and configuration files. Chrome's packaged manifest should match the extension source version.
5. Purge cached responses for the former raw Untitled UI asset paths. Verify the old public asset URLs return raster previews and the raw SVG endpoints reject this collection.

## Production privacy checks

- Exclude pairing, auth, OAuth consent, and account URLs from access-log and analytics collection. Review GA4 Enhanced Measurement and data redaction settings. Confirm page location and referrer omit query strings. Check retained browser-pairing URLs in authorized incident records without exporting raw codes to tickets or chat.
- On self-hosted installations, configure `TRUSTED_CLIENT_IP_HEADER` only when ingress replaces that header with a verified single IP address. Vercel uses its platform forwarding header. Verify distributed limits across instances.
- Schedule `select public.prune_integration_data();` daily in the authorized database scheduler. Review the schema of existing search and export logs first. The routine prunes historical events by `created_at` when that timestamp column is present.
- Verify effective Supabase privileges and row-level security using staging roles. Confirm that browser roles cannot read historical telemetry tables, access rate-limit buckets, or call privileged pairing and OAuth functions directly.
- Confirm network and privacy behavior in the signed-in vendor hosts before submitting to their stores.

# Orion admin release publishing setup

The admin panel uses Supabase email/password authentication. It does **not** ask an administrator to connect GitHub.

Installer files are published as assets on GitHub Releases in the same `narahcgg-wq/OrionOptimized` repository. The public website reads the latest published release and automatically exposes its `.exe` asset.

## One-time GitHub credential setup

1. In GitHub, create a **fine-grained personal access token** for the `OrionOptimized` repository only.
2. Grant **Contents: Read and write** permission. No organization permissions are needed.
3. Copy the token once. Do not put it in `admin/config.js`, website JavaScript, or a commit.
4. Open the Supabase project `hbxlminrepyoulatkdyy`.
5. Open **Edge Functions → Secrets** and add:
   - Name: `ORION_GITHUB_TOKEN`
   - Value: the fine-grained token created above.
6. Keep the token private and rotate it if it is ever exposed.

The deployed `orion-release-publisher` Edge Function validates the Supabase session and the exact administrator email before using this server-side secret. The token never reaches the browser.

## Publishing

1. Sign in at `/admin/` with the authorized Supabase Auth account.
2. Enter a unique version tag (for example `v1.0.0`) and release title.
3. Add release notes and choose the Windows `.exe` file.
4. Select **Publish release**.

The function creates a draft release, uploads the installer, and publishes the release only after the asset upload succeeds. If the upload fails, it attempts to remove the draft release.

## Notes

- There is no application-defined 95 MB upload cap. The publisher buffers the selected installer so GitHub receives a request with a known `Content-Length`; uploads are therefore bounded by Supabase Edge Function memory (256 MB) and request-duration limits. Very large installers may require a dedicated streaming upload service rather than this Edge Function.
- GitHub Releases are attached to the main Orion repository; installer binaries are not committed into the source tree.
- The public website only displays a download button when a published release contains an `.exe` asset.
- Never commit personal access tokens or passwords.

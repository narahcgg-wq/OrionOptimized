# Orion Optimized — Supabase

This repository is a static GitHub Pages site connected to Supabase.

## Project

- Project: `OrionDatabase-IN`
- Region: `ap-south-1` (Mumbai, India)
- Project ref: `hbxlminrepyoulatkdyy`
- API URL: `https://hbxlminrepyoulatkdyy.supabase.co`
- Browser SDK: `@supabase/supabase-js@2.121.0`
- Browser key: Supabase **publishable** key only. It is intentionally public and is protected by grants and Row Level Security.
- The earlier `OrionDatabase` project in `eu-west-1` is not used by the website. It was left untouched; the production schema was created in this Mumbai project, and there were no user rows to migrate.

Never place a Supabase secret key or legacy service-role key in this repository, a browser, or a GitHub Pages setting.

## Website-connected tables

### `public.waitlist_subscribers`

The public launch form inserts only `email` and `source`.

- RLS enabled.
- Anonymous and authenticated visitors may INSERT.
- Anonymous visitors cannot SELECT, UPDATE, or DELETE.
- Column-level INSERT grants prevent visitors from setting IDs or timestamps.
- Email is normalized to lowercase and validated by a database constraint.
- A unique case-insensitive index prevents duplicate signups.

View signups in Supabase Dashboard → Table Editor → `waitlist_subscribers`. Do not expose this table through a public list or endpoint.

### `public.app_releases`

The website reads the newest published Windows release.

- RLS enabled.
- Public SELECT policy exposes only rows where `is_published = true`.
- Release writes are restricted to authenticated users whose server-managed `app_metadata.role` is `admin`.
- The browser rejects non-HTTPS download links.

To publish a release, use the Supabase SQL Editor as a project administrator. Replace the sample values and URL:

```sql
insert into public.app_releases
  (version, title, release_notes, platform, download_url, is_published, published_at)
values
  ('0.1.0', 'Orion Optimized 0.1.0', 'First public release.', 'windows',
   'https://downloads.example.com/orion-setup.exe', true, now());
```

Only publish a real installer URL after the release has been built and verified. The website will display the latest published version and enable its download link automatically.

To withdraw a release, set `is_published = false` in the Supabase Dashboard.

## Future-ready tables

- `public.profiles`: one profile row per authenticated Supabase user; users can access only their own row.
- `public.feedback`: authenticated users can submit and read only their own feedback.

These two tables are database foundations only. The current static marketing site does not expose account or feedback forms.

## Local development

This is a static site; no build step or environment file is required. The public project URL and publishable key are configured in `script.js`. Use only the publishable key in client code. RLS and database grants—not key secrecy—protect public data.

The Supabase JavaScript SDK is loaded from jsDelivr at the exact version pinned in `index.html`.


## Authentication and administrator dashboard

The public website uses Supabase Auth email/password accounts. Customer accounts can read and update only their own profile and submit their own feedback. Passwords are managed only by Supabase Auth and are never stored in public tables or exposed to browser code.

The administrator dashboard is available at `/admin.html`. Its UI checks the authenticated user's server-issued `app_metadata.role` claim, and database RLS independently enforces administrator access for waitlist, feedback, profiles, and release management. A user-editable `user_metadata` field is never used for authorization.

### Promote the initial administrator

1. The intended administrator creates an account through the website and confirms the email address.
2. In the Supabase SQL Editor, promote that exact account using its verified email (replace the email literal with the account's email):

```sql
update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb)
  || jsonb_build_object('role', 'admin')
where lower(email) = lower('ADMIN_EMAIL_HERE');
```

3. Confirm exactly one row was updated. The administrator must sign out and sign back in (or refresh their session) so the new app_metadata claim is present in the JWT.

To revoke access:

```sql
update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) - 'role'
where lower(email) = lower('ADMIN_EMAIL_HERE');
```

Never grant admin by accepting a browser-submitted role, password, or user_metadata value. Do not place a service-role or secret key in website files.

### Auth redirect configuration

In Supabase Dashboard → Authentication → URL Configuration, set the Site URL to:

`https://narahcgg-wq.github.io/OrionOptimized/`

Add that exact URL to the Redirect URLs allowlist so email confirmation and password reset links return to the GitHub Pages site.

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

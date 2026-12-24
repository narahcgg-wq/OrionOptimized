import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const OWNER = "narahcgg-wq";
const REPO = "OrionOptimized";
const ADMIN_EMAIL = "narahc.gg@gmail.com";
const GITHUB_API = "https://api.github.com";

const corsHeaders = {
  "Access-Control-Allow-Origin": "https://narahcgg-wq.github.io",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
};

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}

async function github(path: string, token: string, init: RequestInit = {}) {
  const response = await fetch(GITHUB_API + path, {
    ...init,
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${token}`,
      "X-GitHub-Api-Version": "2022-11-28",
      ...(init.headers || {}),
    },
  });
  const data = response.status === 204 ? null : await response.json().catch(() => null);
  if (!response.ok) {
    const error = (data && typeof data.message === "string") ? data.message : `GitHub API error ${response.status}`;
    throw new Error(error);
  }
  return data;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);

  const origin = req.headers.get("origin");
  if (origin && origin !== "https://narahcgg-wq.github.io") return json({ error: "Origin not allowed." }, 403);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const supabaseKey = Deno.env.get("SUPABASE_ANON_KEY");
  const githubToken = Deno.env.get("ORION_GITHUB_TOKEN");
  if (!supabaseUrl || !supabaseKey) return json({ error: "Authentication service is not configured." }, 500);
  if (!githubToken) return json({ error: "GitHub publishing is not configured. Add ORION_GITHUB_TOKEN to Supabase Edge Function secrets." }, 503);

  const authorization = req.headers.get("authorization") || "";
  if (!authorization.startsWith("Bearer ")) return json({ error: "Sign in is required." }, 401);
  const authResponse = await fetch(`${supabaseUrl}/auth/v1/user`, {
    headers: { apikey: supabaseKey, Authorization: authorization },
  });
  if (!authResponse.ok) return json({ error: "Your admin session is invalid or expired. Sign in again." }, 401);
  const authUser = await authResponse.json().catch(() => null);
  if (String(authUser?.email || "").toLowerCase() !== ADMIN_EMAIL) return json({ error: "This account is not authorized to publish Orion releases." }, 403);

  let releaseId: number | null = null;
  try {
    const form = await req.formData();
    const tag = String(form.get("tag") || "").trim();
    const title = String(form.get("title") || "").trim();
    const body = String(form.get("body") || "").trim();
    const file = form.get("installer");

    if (!/^[A-Za-z0-9._-]{1,40}$/.test(tag)) return json({ error: "Use a valid release tag (letters, numbers, dots, underscores or hyphens)." }, 400);
    if (!title || title.length > 120) return json({ error: "A release title of up to 120 characters is required." }, 400);
    if (!(file instanceof File)) return json({ error: "Choose a Windows .exe installer." }, 400);
    if (!file.name.toLowerCase().endsWith(".exe")) return json({ error: "Only .exe installer files are accepted." }, 400);
    if (file.size < 1) return json({ error: "The selected installer is empty." }, 400);

    const draft = await github(`/repos/${OWNER}/${REPO}/releases`, githubToken, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        tag_name: tag,
        name: title,
        body: body.slice(0, 10000),
        draft: true,
        prerelease: false,
        target_commitish: "main",
      }),
    });
    releaseId = draft.id;

    const uploadUrl = String(draft.upload_url || "").replace(/\{[^}]+\}$/, "");
    if (!uploadUrl) throw new Error("GitHub did not return an installer upload URL.");
    const assetUrl = new URL(uploadUrl);
    assetUrl.searchParams.set("name", file.name.replace(/[^A-Za-z0-9._-]/g, "_"));

    // GitHub's release-asset endpoint requires a request with a known Content-Length.
    // A bare File.stream() is sent as a streaming/chunked body by fetch in this runtime,
    // which GitHub rejects with "bad content length". A byte buffer gives fetch a
    // determinable body length so it can send the required Content-Length automatically.
    const installerBytes = new Uint8Array(await file.arrayBuffer());
    const assetResponse = await fetch(assetUrl, {
      method: "POST",
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${githubToken}`,
        "X-GitHub-Api-Version": "2022-11-28",
        "Content-Type": "application/octet-stream",
      },
      body: installerBytes,
    });
    const assetText = await assetResponse.text();
    let asset: any = null;
    try { asset = assetText ? JSON.parse(assetText) : null; } catch { /* preserve upstream text below */ }
    if (!assetResponse.ok) {
      const detail = asset?.message || assetText.slice(0, 500) || `HTTP ${assetResponse.status}`;
      throw new Error(`GitHub rejected the installer upload (${assetResponse.status}): ${detail}`);
    }

    const published = await github(`/repos/${OWNER}/${REPO}/releases/${releaseId}`, githubToken, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ draft: false, prerelease: false }),
    });

    return json({
      success: true,
      tag,
      releaseUrl: published.html_url,
      assetName: asset.name,
      assetUrl: asset.browser_download_url,
    });
  } catch (error) {
    if (releaseId !== null) {
      await github(`/repos/${OWNER}/${REPO}/releases/${releaseId}`, githubToken, { method: "DELETE" }).catch(() => null);
    }
    const message = error instanceof Error ? error.message : "Release publishing failed.";
    return json({ error: message }, 400);
  }
});
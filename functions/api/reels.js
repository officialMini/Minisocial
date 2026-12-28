const API_VERSION = "v26.0";

export async function onRequestGet({ env }) {
  const accessToken = env.INSTAGRAM_ACCESS_TOKEN;
  const instagramUserId = env.INSTAGRAM_USER_ID;

  if (!accessToken || !instagramUserId) {
    return json({
      error: "Instagram is not configured yet. Add the required Cloudflare secrets."
    }, 503);
  }

  const fields = "id,media_type,media_url,thumbnail_url,permalink,timestamp";
  const endpoint = new URL(
    `https://graph.instagram.com/${API_VERSION}/${encodeURIComponent(instagramUserId)}/media`
  );
  endpoint.searchParams.set("fields", fields);
  endpoint.searchParams.set("limit", "30");

  try {
    const upstream = await fetch(endpoint, {
      headers: { Authorization: `Bearer ${accessToken}` }
    });
    const payload = await upstream.json();

    if (!upstream.ok || payload.error) {
      return json({
        error: "Instagram could not return media. Check the account authorization and token."
      }, upstream.status === 429 ? 429 : 502);
    }

    // The API returns media owned by the authorized account, not Instagram's
    // public recommendation feed. Keep video items for the Reels-style view.
    const videos = (payload.data || []).filter(item => item.media_type === "VIDEO");
    return json({ data: videos });
  } catch {
    return json({ error: "Unable to contact Instagram right now." }, 502);
  }
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store"
    }
  });
}
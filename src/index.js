const API_VERSION = "v26.0";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/reels") {
      if (request.method !== "GET") {
        return json({ error: "Method not allowed" }, 405, { Allow: "GET" });
      }

      const token = env.INSTAGRAM_ACCESS_TOKEN;
      const userId = env.INSTAGRAM_USER_ID;
      if (!token || !userId) {
        return json({ error: "Instagram account is not configured yet." }, 503);
      }

      const endpoint = new URL(
        `https://graph.instagram.com/${API_VERSION}/${encodeURIComponent(userId)}/media`
      );
      endpoint.searchParams.set(
        "fields",
        "id,media_type,media_url,thumbnail_url,permalink,timestamp,caption"
      );
      endpoint.searchParams.set("limit", "30");

      try {
        const upstream = await fetch(endpoint, {
          headers: { Authorization: `Bearer ${token}` }
        });
        const payload = await upstream.json();

        if (!upstream.ok || payload.error) {
          return json({
            error: "Instagram request failed. Check the account authorization and token."
          }, 502);
        }

        const videos = (payload.data || []).filter(item => item.media_type === "VIDEO");
        return json({ data: videos });
      } catch {
        return json({ error: "Could not contact Instagram." }, 502);
      }
    }

    return env.ASSETS.fetch(request);
  }
};

function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...extraHeaders
    }
  });
}
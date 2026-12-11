export default {
  async fetch(request, env) {
    const corsHeaders = {
      "Access-Control-Allow-Origin": "https://simplyyrosan.github.io",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Content-Type": "application/json"
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders });
    }
    if (request.method !== "POST") {
      return new Response(JSON.stringify({ error: "Method not allowed" }), { status: 405, headers: corsHeaders });
    }

    try {
      const text = await request.text();
      if (text.length > 65536) {
        return new Response(JSON.stringify({ error: "Preset payload too large" }), { status: 413, headers: corsHeaders });
      }
      const raw = JSON.parse(text);
      if (!Array.isArray(raw.subjects) || raw.subjects.length === 0 || !Array.isArray(raw.timetableEntries) || raw.timetableEntries.length === 0) {
        return new Response(JSON.stringify({ error: "Preset must include subjects and timetableEntries" }), { status: 400, headers: corsHeaders });
      }

      const ghRes = await fetch("https://api.github.com/repos/simplyyrosan/atveyn-preset/dispatches", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${env.GITHUB_TOKEN}`,
          "Accept": "application/vnd.github+json",
          "User-Agent": "Atveyn-Preset-Relay"
        },
        body: JSON.stringify({
          event_type: "publish-preset",
          client_payload: {
            preset: {
              name: raw.name,
              institution: raw.institution,
              semester: raw.semester,
              author: raw.author || "anonymous",
              subjects: raw.subjects,
              timetableEntries: raw.timetableEntries
            }
          }
        })
      });

      if (!ghRes.ok) {
        const errText = await ghRes.text();
        return new Response(JSON.stringify({ error: `GitHub API error: ${ghRes.status} ${errText}` }), { status: 502, headers: corsHeaders });
      }

      return new Response(JSON.stringify({ ok: true }), { status: 200, headers: corsHeaders });
    } catch (err) {
      return new Response(JSON.stringify({ error: err.message || "Invalid JSON" }), { status: 400, headers: corsHeaders });
    }
  }
};
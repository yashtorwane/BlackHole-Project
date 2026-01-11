import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { fileName, fileType, fileSize } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");

    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    if (!fileName) {
      throw new Error("fileName is required");
    }

    console.log(`Generating AI tags for: ${fileName} (${fileType}, ${fileSize} bytes)`);

    const systemPrompt = `You are a file tagging assistant. Generate descriptive, searchable tags for files based on their metadata.

Generate 5-10 relevant tags that describe:
- The likely content type (document, photo, music, video, code, etc.)
- The file format category
- Possible use cases or contexts
- Descriptive keywords from the filename
- Time-related tags if the filename contains dates
- Color-related tags if relevant (e.g., "blue" in filename)
- Category tags (work, personal, project, etc.)

Return ONLY a JSON array of lowercase tags, no explanation. Example: ["document", "pdf", "report", "work", "quarterly"]`;

    const userPrompt = `File: "${fileName}"
Type: ${fileType || "unknown"}
Size: ${fileSize} bytes

Generate searchable tags for this file.`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        console.log("Rate limited, returning default tags");
        return new Response(
          JSON.stringify({ tags: ["file", "upload"] }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (response.status === 402) {
        console.log("Payment required, returning default tags");
        return new Response(
          JSON.stringify({ tags: ["file", "upload"] }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      const text = await response.text();
      console.error("AI gateway error:", response.status, text);
      throw new Error("AI gateway error");
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content || "";

    console.log("AI response:", content);

    // Parse the JSON array from the response
    let tags: string[] = [];
    try {
      const jsonMatch = content.match(/\[[\s\S]*?\]/) || [null];
      if (jsonMatch[0]) {
        tags = JSON.parse(jsonMatch[0]);
        // Ensure all tags are lowercase strings
        tags = tags.filter((t: any) => typeof t === "string").map((t: string) => t.toLowerCase().trim());
      }
    } catch (parseError) {
      console.error("Failed to parse AI response:", parseError);
      // Extract words from filename as fallback tags
      tags = fileName
        .replace(/\.[^/.]+$/, "") // Remove extension
        .split(/[\s_\-\.]+/)
        .filter((word: string) => word.length > 2)
        .map((word: string) => word.toLowerCase());
    }

    // Ensure we have at least some tags
    if (tags.length === 0) {
      const ext = fileName.split(".").pop()?.toLowerCase() || "file";
      tags = [ext, "upload"];
    }

    console.log("Generated tags:", tags);

    return new Response(JSON.stringify({ tags }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Generate tags error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error", tags: ["file", "upload"] }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});

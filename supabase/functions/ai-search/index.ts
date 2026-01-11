import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface FileRecord {
  id: string;
  file_name: string;
  file_type: string;
  file_size: number;
  created_at: string;
  is_linked: boolean;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { query, files } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");

    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    if (!query || !files || !Array.isArray(files)) {
      throw new Error("Invalid request: query and files are required");
    }

    console.log(`AI Search query: "${query}" across ${files.length} files`);

    // Build file context for AI
    const fileContext = files.map((file: FileRecord) => ({
      id: file.id,
      name: file.file_name,
      type: file.file_type,
      size: file.file_size,
      created: file.created_at,
      isLinked: file.is_linked,
    }));

    const systemPrompt = `You are a file search assistant. Given a natural language query and a list of files, identify which files match the user's request.

Consider:
- File names (partial matches, similar words)
- File types (PDFs, images, documents, videos, audio, archives)
- Dates (relative dates like "last week", "yesterday", "this month")
- File sizes
- Whether files are linked (duplicates)

Today's date is: ${new Date().toISOString().split("T")[0]}

Return a JSON object with:
- matchedFileIds: array of file IDs that match the query
- explanation: brief explanation of why these files match (1-2 sentences)

If no files match, return an empty array for matchedFileIds.`;

    const userPrompt = `Query: "${query}"

Files:
${JSON.stringify(fileContext, null, 2)}

Return only valid JSON.`;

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
        return new Response(
          JSON.stringify({ error: "Rate limits exceeded, please try again later." }),
          {
            status: 429,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "Payment required, please add credits." }),
          {
            status: 402,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }
      const text = await response.text();
      console.error("AI gateway error:", response.status, text);
      throw new Error("AI gateway error");
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content || "";

    console.log("AI response:", content);

    // Parse the JSON from the response
    let result;
    try {
      // Extract JSON from potential markdown code blocks
      const jsonMatch = content.match(/```(?:json)?\s*([\s\S]*?)```/) || [null, content];
      const jsonStr = jsonMatch[1].trim();
      result = JSON.parse(jsonStr);
    } catch (parseError) {
      console.error("Failed to parse AI response:", parseError);
      result = { matchedFileIds: [], explanation: "Unable to process search results" };
    }

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("AI search error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});

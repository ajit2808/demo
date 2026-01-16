export default {
  async fetch(request) {
    // Allow only POST
    if (request.method !== "POST") {
      return new Response("Method not allowed", { status: 405 });
    }

    try {
      const body = await request.json();

      const {
        apiKey,
        model = "claude-3-5-sonnet-20240620",
        temperature = 0.2,
        question,
        dataset
      } = body || {};

      if (!apiKey) {
        return new Response(
          JSON.stringify({ error: "Claude API key missing" }),
          { status: 400, headers: { "Content-Type": "application/json" } }
        );
      }

      if (!question) {
        return new Response(
          JSON.stringify({ error: "Question is required" }),
          { status: 400, headers: { "Content-Type": "application/json" } }
        );
      }

      // Limit dataset size to protect token usage
      const datasetText = dataset
        ? JSON.stringify(dataset).slice(0, 12000)
        : "No dataset provided";

      const claudePayload = {
        model,
        max_tokens: 1024,
        temperature,
        system:
          "You are a Power BI AI Agent. Answer ONLY using the provided dataset. " +
          "If the answer cannot be derived from the dataset, say so clearly.",
        messages: [
          {
            role: "user",
            content: `
Dataset:
${datasetText}

User Question:
${question}
            `
          }
        ]
      };

      const claudeResponse = await fetch(
        "https://api.anthropic.com/v1/messages",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-api-key": apiKey,
            "anthropic-version": "2023-06-01"
          },
          body: JSON.stringify(claudePayload)
        }
      );

      const claudeData = await claudeResponse.json();

      const answer =
        claudeData?.content?.[0]?.text ||
        "No response returned from Claude.";

      return new Response(
        JSON.stringify({ answer }),
        {
          headers: {
            "Content-Type": "application/json",
            "Access-Control-Allow-Origin": "*"
          }
        }
      );
    } catch (err) {
      return new Response(
        JSON.stringify({
          error: "Internal error",
          details: String(err)
        }),
        {
          status: 500,
          headers: {
            "Content-Type": "application/json",
            "Access-Control-Allow-Origin": "*"
          }
        }
      );
    }
  }
};

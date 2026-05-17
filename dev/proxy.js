/* eslint-disable no-console */
const express = require("express");
const cors = require("cors");

const app = express();
const port = process.env.PORT || 8787;

app.use(cors());
app.use(express.json({ limit: "1mb" }));

app.post("/proxy", async (req, res) => {
  const { endpoint, apiKey, provider, modelId, body } = req.body || {};

  if (!endpoint || !apiKey) {
    return res.status(400).json({ error: "endpoint and apiKey are required" });
  }

  try {
    const headers = {
      "Content-Type": "application/json"
    };

    if (provider === "azure") {
      headers["api-key"] = apiKey;
    } else if (provider === "openai") {
      headers["Authorization"] = `Bearer ${apiKey}`;
    }

    const payload = provider === "gemini"
      ? body
      : { model: modelId, ...body };

    const upstream = await fetch(endpoint, {
      method: "POST",
      headers,
      body: JSON.stringify(payload)
    });

    const json = await upstream.json();
    return res.status(upstream.status).json(json);
  } catch (error) {
    return res.status(500).json({ error: String(error) });
  }
});

app.listen(port, () => {
  console.log(`Proxy listening on http://localhost:${port}`);
});

import express from "express";
import cors from "cors";

const app = express();
app.use(cors());
app.use(express.json());

const GROQ_API_KEY = process.env.GROQ_API_KEY;
const ELEVENLABS_API_KEY = process.env.ELEVENLABS_API_KEY;

app.post("/api/messages", async (req, res) => {
  try {
    const { max_tokens, system, messages } = req.body;

    const openaiMessages = [
      { role: "system", content: system },
      ...messages,
    ];
    
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model: "llama-3.3-70b-versatile",
        max_tokens: max_tokens || 1000,
        messages: openaiMessages,
      }),
    });

    const data = await response.json();
    console.log("Groq response:", JSON.stringify(data));


    
    
    const text = data.choices?.[0]?.message?.content ?? "";
    res.json({ content: [{ type: "text", text }] });

  } catch (err) {
    console.error("Proxy error:", err);
    res.status(500).json({ error: "Proxy request failed" });
  }
});


app.post("/api/speak", async (req, res) => {
  try {
    const { text, voiceId } = req.body;
    const response = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "xi-api-key": ELEVENLABS_API_KEY,
        },
        body: JSON.stringify({
          text,
          model_id: "eleven_multilingual_v2",
          voice_settings: { stability: 0.65, similarity_boost: 0.85, style: 0.35 },
        }),
      }
    );
    if (!response.ok) throw new Error("ElevenLabs failed");
    const buffer = await response.arrayBuffer();
    res.set("Content-Type", "audio/mpeg");
    res.send(Buffer.from(buffer));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(3001, () => console.log("Proxy server running on port 3001"));
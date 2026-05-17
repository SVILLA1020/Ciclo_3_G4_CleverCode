import * as React from "react";

type Provider = "openai" | "azure" | "gemini";

export interface DataPoint {
  category: string;
  value: number;
}

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface ChatProps {
  rows: DataPoint[];
  columns: string[];
  apiKey: string;
  endpoint: string;
  modelId: string;
  provider: Provider;
}

const buildNarrativeContext = (rows: DataPoint[], columns: string[]): string => {
  const total = rows.reduce((sum, r) => sum + (Number.isFinite(r.value) ? r.value : 0), 0);
  const sorted = [...rows].sort((a, b) => b.value - a.value);
  const top = sorted.slice(0, 5).map((d) => `${d.category}: ${d.value}`).join(", ");
  const avg = rows.length ? total / rows.length : 0;

  return [
    `Columns: ${columns.join(", ") || "n/a"}`,
    `Rows: ${rows.length}`,
    `Total: ${total.toFixed(2)}`,
    `Average: ${avg.toFixed(2)}`,
    `Top categories: ${top || "n/a"}`,
    "Analyze trends, variations, outliers and create narrative insights in concise bullet points when helpful."
  ].join("\n");
};

export const ChatComponent: React.FC<ChatProps> = ({ rows, columns, apiKey, endpoint, modelId, provider }) => {
  const [messages, setMessages] = React.useState<ChatMessage[]>([
    { role: "assistant", content: "Hola, soy tu asistente. Pregúntame sobre tus datos." }
  ]);
  const [input, setInput] = React.useState("");
  const [loading, setLoading] = React.useState(false);

  React.useEffect(() => {
    setMessages([
      { role: "assistant", content: "Contexto de datos actualizado por filtros/página. ¿Qué deseas analizar ahora?" }
    ]);
  }, [rows, columns]);

  const sendMessage = async (): Promise<void> => {
    if (!input.trim() || !apiKey || !endpoint || !modelId) return;

    const userMessage: ChatMessage = { role: "user", content: input.trim() };
    const nextMessages = [...messages, userMessage];
    setMessages(nextMessages);
    setInput("");
    setLoading(true);

    const systemPrompt: ChatMessage = {
      role: "system",
      content: `You are a BI analyst assistant. Use this dataset context:\n${buildNarrativeContext(rows, columns)}`
    };

    try {
      let response: Response;

      if (provider === "gemini") {
        response = await fetch(`${endpoint}?key=${encodeURIComponent(apiKey)}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [...nextMessages].map((m) => ({
              role: m.role === "assistant" ? "model" : "user",
              parts: [{ text: m.content }]
            })),
            systemInstruction: { parts: [{ text: systemPrompt.content }] }
          })
        });
      } else {
        const authHeader = provider === "azure" ? { "api-key": apiKey } : { Authorization: `Bearer ${apiKey}` };

        response = await fetch(endpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...authHeader
          },
          body: JSON.stringify({
            model: modelId,
            messages: [systemPrompt, ...nextMessages],
            temperature: 0.2
          })
        });
      }

      const json = await response.json();
      const assistantText = provider === "gemini"
        ? json?.candidates?.[0]?.content?.parts?.[0]?.text
        : json?.choices?.[0]?.message?.content;

      setMessages((prev) => [...prev, { role: "assistant", content: assistantText || "No se recibió respuesta." }]);
    } catch (error) {
      setMessages((prev) => [...prev, { role: "assistant", content: `Error al consultar el modelo: ${String(error)}` }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ fontFamily: "Segoe UI", height: "100%", display: "flex", flexDirection: "column" }}>
      <div style={{ flex: 1, overflowY: "auto", border: "1px solid #ddd", borderRadius: 4, padding: 8, marginBottom: 8 }}>
        {messages.map((m, i) => (
          <div key={i} style={{ marginBottom: 8 }}>
            <strong>{m.role === "assistant" ? "IA" : m.role === "user" ? "Tú" : "Sistema"}:</strong> {m.content}
          </div>
        ))}
      </div>
      <div style={{ display: "flex", gap: 8 }}>
        <input
          style={{ flex: 1 }}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Pregunta por tendencias, variaciones, outliers..."
          onKeyDown={(e) => e.key === "Enter" && sendMessage()}
        />
        <button onClick={sendMessage} disabled={loading}>{loading ? "Consultando..." : "Enviar"}</button>
      </div>
    </div>
  );
};

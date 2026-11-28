import { z } from "zod";
import { ParagonSchema, PROMPT } from "./receiptSchema.js";

export async function extractReceiptLocal({ buffer, mime, ollamaUrl, model }) {
  const schema = z.toJSONSchema(ParagonSchema);
  const res = await fetch(`${ollamaUrl}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model,
      stream: false,
      format: schema,
      messages: [
        {
          role: "user",
          content: PROMPT,
          images: [buffer.toString("base64")],
        },
      ],
    }),
  });

  if (!res.ok) {
    throw new Error(`Ollama HTTP ${res.status}: ${(await res.text()).slice(0, 300)}`);
  }

  const data = await res.json();
  const content = data.message?.content;
  if (!content) {
    throw new Error("Ollama zwróciło pustą odpowiedź.");
  }
  return content;
}

// src/geminiHelper.js
import { GoogleGenerativeAI } from "@google/generative-ai";

const g = new GoogleGenerativeAI(import.meta.env.VITE_GEMINI_API_KEY);

export async function getSlotSuggestion(user, currentSlots) {
  /*
    user = { carType, license, departure }
    currentSlots = current parking slots array
  */

  const prompt = `
  I have a parking lot with 12 slots. Current slots: ${JSON.stringify(
    currentSlots
  )}.
  A new car has arrived: ${JSON.stringify(user)}.
  Recommend the best slot number to park it, considering double parking if possible.
  Return only the slot index (0-11). If double parking is suggested, mark double: true.
  `;

  try {
    const model = g.getGenerativeModel({ model: "gemini-1.5-flash-latest" });
    const response = await model.generateContent(prompt);
    const text = response.output[0].content[0].text.trim();
    // parse JSON if Gemini returns structured response
    return JSON.parse(text);
  } catch (err) {
    console.error("Gemini error:", err);
    // fallback: return first free slot
    const freeIndex = currentSlots.findIndex((s) => s.status === "free");
    return { slot: freeIndex, double: false };
  }
}

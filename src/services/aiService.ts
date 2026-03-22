import { GoogleGenAI } from "@google/genai";
import { CATEGORIES } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export async function suggestCategory(description: string): Promise<string> {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Given the following description of a local problem, categorize it into one of these categories: ${CATEGORIES.join(", ")}. Return ONLY the category name.
      
      Description: ${description}`,
    });

    const category = response.text?.trim() || "Other";
    return CATEGORIES.includes(category) ? category : "Other";
  } catch (error) {
    console.error("AI Categorization failed:", error);
    return "Other";
  }
}

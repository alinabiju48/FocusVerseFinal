
import { GoogleGenAI, Type } from "@google/genai";

// Initialize Gemini API client using the environment variable directly as required
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const getStudyAssistance = async (question: string, context?: string) => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Context: ${context || 'General Study Session'}\n\nUser Question: ${question}`,
      config: {
        systemInstruction: "You are a helpful study assistant. Provide concise, clear explanations, study tips, or summaries to help the user learn. If asked about a specific subject, be accurate and educational.",
        temperature: 0.7,
      },
    });

    // Use the .text property directly as it is not a method
    return response.text || "I'm not sure how to answer that right now.";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "I'm having trouble connecting to my study notes right now. How else can I help?";
  }
};

export const getQuickTips = async (topic: string) => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Provide 3 quick study tips for: ${topic}`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.STRING
          }
        }
      }
    });
    
    // Extract text and trim it before parsing to JSON
    const text = response.text?.trim();
    if (!text) {
      return ["Stay hydrated", "Take short breaks", "Active recall is key"];
    }
    return JSON.parse(text);
  } catch (error) {
    console.error("Quick tips error:", error);
    return ["Stay hydrated", "Take short breaks", "Active recall is key"];
  }
};

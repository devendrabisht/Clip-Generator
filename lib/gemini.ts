import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.NEXT_PUBLIC_GEMINI_API_KEY! });

export interface Highlight {
  start: number;
  end: number;
  title: string;
  description: string;
  score: number;
}

export async function analyzeVideoHighlights(videoDescription: string, transcript: string): Promise<Highlight[]> {
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: `Analyze this video transcript and description to find the most viral, engaging segments for YouTube Shorts/Instagram Reels. 
    Return a JSON array of highlights with start/end times in seconds.
    
    Video Description: ${videoDescription}
    Transcript: ${transcript}
    `,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            start: { type: Type.NUMBER, description: "Start time in seconds" },
            end: { type: Type.NUMBER, description: "End time in seconds" },
            title: { type: Type.STRING, description: "Catchy title for the short" },
            description: { type: Type.STRING, description: "Brief explanation of why this is viral" },
            score: { type: Type.NUMBER, description: "Virality score 1-100" }
          },
          required: ["start", "end", "title", "description", "score"]
        }
      }
    }
  });

  try {
    return JSON.parse(response.text || "[]");
  } catch (e) {
    console.error("Failed to parse Gemini response", e);
    return [];
  }
}

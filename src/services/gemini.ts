import { GoogleGenAI } from "@google/genai";

// Use the hardcoded key temporarily to fix the error
// IMPORTANT: Remove this and use env variables after testing!
const API_KEY = "AIzaSyCPAIZVGE-gd5OvfMskkZs03NSNRfq_uA8";

const ai = new GoogleGenAI({ apiKey: API_KEY });

export interface TryOnRequest {
  gender: string;
  category: string;
  style: string;
  baseImage?: string; // base64
  garments?: Record<string, string | null>;
}

export async function generateVirtualTryOn(request: TryOnRequest): Promise<string> {
  const { gender, category, style, baseImage, garments } = request;
  
  let prompt = `System: HIGH-PRECISION VIRTUAL TRY-ON.
    You are a professional AI fashion renderer.
    
    Task: Render the EXACT person provided in the first image wearing the specified outfit.
    
    Mandatory Requirements:
    1. FACE PRESERVATION: The face of the generated person MUST be an identical match to the person in the base image. Do not genericize or change facial features.
    2. IDENTITY: Maintain the exact hair style, skin tone, and body proportions of the person provided.
    3. OUTFIT RENDER: Apply the ${style} ${category} to the person.
    4. QUALITY: High-quality 3D digital human style, studio lighting, sharp focus, full body fashion shot.
    5. ENVIRONMENT: Neutral, clean studio background.`;

  const contents = {
    parts: [] as any[]
  };

  if (baseImage) {
    contents.parts.push({
      inlineData: {
        data: baseImage.split(',')[1],
        mimeType: "image/jpeg"
      }
    });
    prompt += `\n\nReference person: The person in this image. They are the model for the try-on.`;
  } else {
    // Fallback if no base image is provided
    prompt = `Create a high-quality 3D digital human avatar. Gender: ${gender}. Wearing: ${style} ${category}. Realistic fashion photography.`;
  }

  if (garments) {
    Object.entries(garments).forEach(([cat, data]) => {
      if (data) {
        contents.parts.push({
          inlineData: {
            data: data.split(',')[1],
            mimeType: "image/jpeg"
          }
        });
        prompt += `\n\nGarment Reference for ${cat}: The clothing in this image. The model must be wearing this exact ${cat}.`;
      }
    });
  }

  // Add the final prompt as the last part
  contents.parts.push({ text: prompt });

  try {
    console.log("Sending request to Gemini API...");
    const response = await ai.models.generateContent({
      model: 'gemini-2.0-flash-exp',
      contents: contents,
    });

    console.log("Response received:", response);

    for (const part of response.candidates[0].content.parts) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
  } catch (error) {
    console.error("Detailed API Error:", error);
    throw new Error(`Gemini API Error: ${error.message}`);
  }

  throw new Error("No image generated");
}
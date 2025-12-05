import { GoogleGenAI, LiveServerMessage, Modality, Type } from "@google/genai";
import { VeoConfig, ImageGenConfig } from "../types";

// Helper to ensure API key is present (environment variable)
const getAiClient = (apiKeyOverride?: string) => {
  // Prefer override (for Veo paid key), fallback to env
  const key = apiKeyOverride || process.env.API_KEY;
  if (!key) {
    throw new Error("API Key not found in environment or override.");
  }
  return new GoogleGenAI({ apiKey: key });
};

// --- LIVE API ---
export const connectLiveSession = async (
  onOpen: () => void,
  onMessage: (msg: LiveServerMessage) => void,
  onClose: () => void,
  onError: (err: any) => void
) => {
  const ai = getAiClient();
  return ai.live.connect({
    model: 'gemini-2.5-flash-native-audio-preview-09-2025',
    callbacks: {
      onopen: onOpen,
      onmessage: onMessage,
      onclose: onClose,
      onerror: onError
    },
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: {
        voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } },
      },
      systemInstruction: 'You are a helpful, witty, and intelligent AI assistant.',
    }
  });
};

// --- CHAT & REASONING ---
export const generateChatResponse = async (
  history: { role: string; parts: { text: string }[] }[],
  lastMessage: string,
  mode: 'standard' | 'thinking' | 'search' | 'maps' | 'lite'
) => {
  const ai = getAiClient();
  
  let model = 'gemini-3-pro-preview';
  let config: any = {};
  let tools: any[] = [];

  switch (mode) {
    case 'lite':
        model = 'gemini-2.5-flash-lite-latest';
        break;
    case 'thinking':
      model = 'gemini-3-pro-preview';
      config = { thinkingConfig: { thinkingBudget: 32768 } }; // Max for Pro
      break;
    case 'search':
      model = 'gemini-2.5-flash';
      tools = [{ googleSearch: {} }];
      break;
    case 'maps':
      model = 'gemini-2.5-flash';
      tools = [{ googleMaps: {} }];
      // Typically you'd pass location in toolConfig here
      break;
    default:
      model = 'gemini-3-pro-preview'; // Standard complex tasks
  }

  const response = await ai.models.generateContent({
    model,
    contents: [
      ...history,
      { role: 'user', parts: [{ text: lastMessage }] }
    ],
    config: {
      ...config,
      tools: tools.length > 0 ? tools : undefined
    }
  });

  return response;
};

// --- TTS ---
export const generateSpeech = async (text: string) => {
  const ai = getAiClient();
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash-preview-tts",
    contents: [{ parts: [{ text }] }],
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName: 'Kore' },
        },
      },
    },
  });
  return response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
};

// --- CREATIVE STUDIO: IMAGE ---
export const generateImagePro = async (config: ImageGenConfig) => {
    // Check if window.aistudio is available for paid key, otherwise try env
    // NOTE: For 'gemini-3-pro-image-preview', standard key usually works if permitted, 
    // but the prompt emphasized Veo needs paid key. We'll use standard flow for Images unless strict override needed.
    const ai = getAiClient();
    
    // Pro Image Gen
    const response = await ai.models.generateContent({
        model: 'gemini-3-pro-image-preview',
        contents: { parts: [{ text: config.prompt }] },
        config: {
            imageConfig: {
                aspectRatio: config.aspectRatio,
                imageSize: config.imageSize
            }
        }
    });
    
    // Extract images
    const images: string[] = [];
    if (response.candidates?.[0]?.content?.parts) {
        for (const part of response.candidates[0].content.parts) {
            if (part.inlineData && part.inlineData.data) {
                images.push(part.inlineData.data);
            }
        }
    }
    return images;
};

export const editImage = async (base64Image: string, prompt: string) => {
    const ai = getAiClient();
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image', // Nano Banana
        contents: {
            parts: [
                { inlineData: { mimeType: 'image/png', data: base64Image } },
                { text: prompt }
            ]
        }
    });

    const images: string[] = [];
    if (response.candidates?.[0]?.content?.parts) {
        for (const part of response.candidates[0].content.parts) {
            if (part.inlineData && part.inlineData.data) {
                images.push(part.inlineData.data);
            }
        }
    }
    return images;
};

// --- CREATIVE STUDIO: VIDEO (VEO) ---
// Note: Veo requires a PAID key from GCP. We must simulate/handle the key selection.
export const generateVeoVideo = async (veoConfig: VeoConfig) => {
    // Assume user has selected key via window.aistudio logic in UI component
    // We will re-instantiate client here if needed, but for now use process.env or let component pass key
    // The prompt says "The selected API key is available via process.env.API_KEY. It is injected automatically".
    
    const ai = getAiClient(); 
    
    const contents: any = {};
    if (veoConfig.prompt) contents.prompt = veoConfig.prompt;
    if (veoConfig.image) {
        contents.image = {
            imageBytes: veoConfig.image,
            mimeType: 'image/png' // Assuming PNG for simplicity
        };
    }

    let operation = await ai.models.generateVideos({
        model: 'veo-3.1-fast-generate-preview',
        ...contents,
        config: {
            numberOfVideos: 1,
            aspectRatio: veoConfig.aspectRatio,
            resolution: '720p' // Fast preview default
        }
    });

    // Polling
    while (!operation.done) {
        await new Promise(resolve => setTimeout(resolve, 5000));
        operation = await ai.operations.getVideosOperation({ operation: operation });
    }

    const videoUri = operation.response?.generatedVideos?.[0]?.video?.uri;
    if (!videoUri) throw new Error("Video generation failed or no URI returned.");

    // Fetch the actual video bytes
    // Key is required for the download link
    const key = process.env.API_KEY; 
    const videoResponse = await fetch(`${videoUri}&key=${key}`);
    const blob = await videoResponse.blob();
    return URL.createObjectURL(blob);
};

// --- MULTIMODAL ANALYSIS ---
export const analyzeContent = async (
    text: string, 
    media: { data: string, mimeType: string }, 
    type: 'audio' | 'video' | 'image'
) => {
    const ai = getAiClient();
    let model = 'gemini-3-pro-preview';
    
    if (type === 'audio') {
        // "transcribe audio ... use gemini-2.5-flash"
        if (text.toLowerCase().includes('transcribe')) {
             model = 'gemini-2.5-flash';
        }
    }
    
    const response = await ai.models.generateContent({
        model,
        contents: {
            parts: [
                { inlineData: { data: media.data, mimeType: media.mimeType } },
                { text: text || "Describe this content." }
            ]
        }
    });

    return response.text;
};

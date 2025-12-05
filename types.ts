export enum AppView {
  LIVE_CONVERSATION = 'LIVE_CONVERSATION',
  CREATIVE_STUDIO = 'CREATIVE_STUDIO',
  INTELLIGENCE_HUB = 'INTELLIGENCE_HUB',
  MULTIMODAL_LAB = 'MULTIMODAL_LAB'
}

export enum CreativeMode {
  IMAGE_GEN = 'IMAGE_GEN',
  IMAGE_EDIT = 'IMAGE_EDIT',
  VIDEO_GEN = 'VIDEO_GEN'
}

export enum ChatMode {
  STANDARD = 'STANDARD',
  THINKING = 'THINKING',
  GROUNDING_SEARCH = 'GROUNDING_SEARCH',
  GROUNDING_MAPS = 'GROUNDING_MAPS',
  TTS = 'TTS'
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
  isThinking?: boolean;
  groundingMetadata?: any;
  audioData?: string; // Base64
  images?: string[]; // Base64
}

export interface VeoConfig {
  prompt: string;
  image?: string; // Base64
  aspectRatio: '16:9' | '9:16';
}

export interface ImageGenConfig {
  prompt: string;
  aspectRatio: '1:1' | '3:4' | '4:3' | '9:16' | '16:9';
  imageSize: '1K' | '2K' | '4K';
}

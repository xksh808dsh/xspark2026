import React, { useState } from 'react';
import { generateImagePro, editImage, generateVeoVideo } from '../services/geminiService';
import { CreativeMode } from '../types';

export const CreativeStudio: React.FC = () => {
  const [mode, setMode] = useState<CreativeMode>(CreativeMode.IMAGE_GEN);
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [uploadedImage, setUploadedImage] = useState<string | null>(null); // Base64
  
  // Configs
  const [aspectRatio, setAspectRatio] = useState<any>('1:1');
  const [imageSize, setImageSize] = useState<any>('1K');
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = (reader.result as string).split(',')[1];
        setUploadedImage(base64);
        setResultUrl(reader.result as string); // Preview input
      };
      reader.readAsDataURL(file);
    }
  };

  const checkVeoAuth = async () => {
    // Cast to any to avoid TypeScript conflict with global AIStudio type
    const win = window as any;
    if (win.aistudio) {
        const hasKey = await win.aistudio.hasSelectedApiKey();
        if (!hasKey) {
            await win.aistudio.openSelectKey();
        }
    } else {
        // Fallback or dev mode warning
        console.warn("window.aistudio not found. Veo may fail if env key is not paid.");
    }
  };

  const handleGenerate = async () => {
    setLoading(true);
    setError(null);
    setResultUrl(null);

    try {
      if (mode === CreativeMode.IMAGE_GEN) {
        const images = await generateImagePro({ prompt, aspectRatio, imageSize });
        if (images.length > 0) {
            setResultUrl(`data:image/png;base64,${images[0]}`);
        }
      } else if (mode === CreativeMode.IMAGE_EDIT) {
        if (!uploadedImage) throw new Error("Please upload an image to edit.");
        const images = await editImage(uploadedImage, prompt);
        if (images.length > 0) {
             setResultUrl(`data:image/png;base64,${images[0]}`);
        }
      } else if (mode === CreativeMode.VIDEO_GEN) {
        await checkVeoAuth();
        const url = await generateVeoVideo({ 
            prompt, 
            aspectRatio: aspectRatio === '9:16' ? '9:16' : '16:9',
            image: uploadedImage || undefined
        });
        setResultUrl(url);
      }
    } catch (e: any) {
        setError(e.message);
    } finally {
        setLoading(false);
    }
  };

  return (
    <div className="flex h-full gap-4">
       {/* Controls Sidebar */}
       <div className="w-80 bg-slate-900 rounded-2xl border border-slate-700 p-6 flex flex-col gap-6 overflow-y-auto">
            <div>
                <h2 className="text-xl font-bold text-white mb-4">Creative Studio</h2>
                <div className="flex flex-col gap-2">
                    <button onClick={() => setMode(CreativeMode.IMAGE_GEN)} className={`p-3 rounded-xl text-left text-sm font-medium transition-colors ${mode === CreativeMode.IMAGE_GEN ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-400 hover:bg-slate-700'}`}>
                        Image Generation (Pro)
                    </button>
                    <button onClick={() => setMode(CreativeMode.IMAGE_EDIT)} className={`p-3 rounded-xl text-left text-sm font-medium transition-colors ${mode === CreativeMode.IMAGE_EDIT ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-400 hover:bg-slate-700'}`}>
                        Image Editing (Flash)
                    </button>
                    <button onClick={() => setMode(CreativeMode.VIDEO_GEN)} className={`p-3 rounded-xl text-left text-sm font-medium transition-colors ${mode === CreativeMode.VIDEO_GEN ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-400 hover:bg-slate-700'}`}>
                        Video Generation (Veo)
                    </button>
                </div>
            </div>

            <div className="space-y-4">
                 <div>
                    <label className="block text-xs font-semibold text-slate-500 mb-2 uppercase">Prompt</label>
                    <textarea 
                        value={prompt}
                        onChange={(e) => setPrompt(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-700 rounded-lg p-3 text-sm text-white focus:border-indigo-500 focus:outline-none min-h-[100px]"
                        placeholder={mode === CreativeMode.IMAGE_EDIT ? "Ex: Add a retro filter..." : "Describe your vision..."}
                    />
                 </div>

                 {(mode === CreativeMode.IMAGE_EDIT || mode === CreativeMode.VIDEO_GEN) && (
                     <div>
                        <label className="block text-xs font-semibold text-slate-500 mb-2 uppercase">Source Image {mode === CreativeMode.VIDEO_GEN && "(Optional)"}</label>
                        <input type="file" accept="image/*" onChange={handleFileChange} className="block w-full text-xs text-slate-400 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-slate-800 file:text-indigo-400 hover:file:bg-slate-700"/>
                     </div>
                 )}

                 {mode !== CreativeMode.IMAGE_EDIT && (
                     <div>
                        <label className="block text-xs font-semibold text-slate-500 mb-2 uppercase">Aspect Ratio</label>
                        <select value={aspectRatio} onChange={(e) => setAspectRatio(e.target.value)} className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-sm text-white">
                            <option value="1:1">1:1 (Square)</option>
                            <option value="16:9">16:9 (Landscape)</option>
                            <option value="9:16">9:16 (Portrait)</option>
                            {mode === CreativeMode.IMAGE_GEN && <option value="3:4">3:4</option>}
                            {mode === CreativeMode.IMAGE_GEN && <option value="4:3">4:3</option>}
                        </select>
                     </div>
                 )}
                 
                 {mode === CreativeMode.IMAGE_GEN && (
                     <div>
                        <label className="block text-xs font-semibold text-slate-500 mb-2 uppercase">Resolution</label>
                        <select value={imageSize} onChange={(e) => setImageSize(e.target.value)} className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-sm text-white">
                            <option value="1K">1K</option>
                            <option value="2K">2K</option>
                            <option value="4K">4K</option>
                        </select>
                     </div>
                 )}
            </div>

            <button 
                onClick={handleGenerate}
                disabled={loading}
                className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-bold py-3 rounded-xl disabled:opacity-50 transition-all shadow-lg shadow-indigo-500/20">
                {loading ? 'Generating...' : 'Create'}
            </button>
            
            {mode === CreativeMode.VIDEO_GEN && (
                <p className="text-[10px] text-slate-500 text-center">
                    Note: Veo requires a paid project API key.
                </p>
            )}
       </div>

       {/* Preview Area */}
       <div className="flex-1 bg-slate-900 rounded-2xl border border-slate-700 p-8 flex items-center justify-center relative overflow-hidden">
            {!resultUrl && !loading && (
                <div className="text-center text-slate-600">
                    <div className="text-6xl mb-4 opacity-20">🎨</div>
                    <p>Your masterpiece will appear here.</p>
                </div>
            )}
            
            {loading && (
                <div className="flex flex-col items-center gap-4">
                    <div className="w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
                    <p className="text-indigo-400 font-medium animate-pulse">
                        {mode === CreativeMode.VIDEO_GEN ? 'Synthesizing Video (May take minutes)...' : 'Rendering...'}
                    </p>
                </div>
            )}

            {resultUrl && !loading && (
                mode === CreativeMode.VIDEO_GEN ? (
                    <video src={resultUrl} controls autoPlay loop className="max-w-full max-h-full rounded-lg shadow-2xl" />
                ) : (
                    <img src={resultUrl} alt="Generated" className="max-w-full max-h-full object-contain rounded-lg shadow-2xl" />
                )
            )}
            
            {error && (
                <div className="absolute bottom-4 left-4 right-4 bg-red-900/90 text-red-100 p-4 rounded-lg text-sm border border-red-500">
                    Error: {error}
                </div>
            )}
       </div>
    </div>
  );
};
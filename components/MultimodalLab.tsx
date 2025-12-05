import React, { useState } from 'react';
import { analyzeContent } from '../services/geminiService';

export const MultimodalLab: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [prompt, setPrompt] = useState('');
  const [response, setResponse] = useState('');
  const [loading, setLoading] = useState(false);
  const [fileType, setFileType] = useState<'image' | 'video' | 'audio' | null>(null);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) {
        setFile(f);
        const type = f.type.startsWith('image') ? 'image' : f.type.startsWith('video') ? 'video' : 'audio';
        setFileType(type);
        
        const reader = new FileReader();
        reader.onloadend = () => setPreview(reader.result as string);
        reader.readAsDataURL(f);
    }
  };

  const handleAnalyze = async () => {
    if (!preview || !fileType) return;
    setLoading(true);
    setResponse('');
    try {
        const base64 = preview.split(',')[1];
        const res = await analyzeContent(prompt, { data: base64, mimeType: file!.type }, fileType);
        setResponse(res || "No analysis returned.");
    } catch (e: any) {
        setResponse(`Error: ${e.message}`);
    } finally {
        setLoading(false);
    }
  };

  return (
    <div className="flex h-full gap-4">
        <div className="w-1/2 flex flex-col gap-4">
            <div className="bg-slate-900 rounded-2xl border border-slate-700 p-6 flex-1 flex flex-col">
                <h2 className="text-xl font-bold text-white mb-4">Multimodal Input</h2>
                
                <div className="flex-1 border-2 border-dashed border-slate-700 rounded-xl flex items-center justify-center relative overflow-hidden bg-slate-950/50 hover:bg-slate-950 transition-colors">
                    {!preview && (
                        <div className="text-center p-8">
                            <p className="text-slate-400 mb-2">Upload Video, Audio, or Image</p>
                            <input type="file" className="absolute inset-0 opacity-0 cursor-pointer" onChange={handleFile} accept="image/*,video/*,audio/*" />
                            <button className="bg-slate-800 text-slate-300 px-4 py-2 rounded-lg text-sm">Select File</button>
                        </div>
                    )}
                    {preview && fileType === 'image' && <img src={preview} className="max-w-full max-h-full object-contain" alt="preview"/>}
                    {preview && fileType === 'video' && <video src={preview} controls className="max-w-full max-h-full" />}
                    {preview && fileType === 'audio' && (
                        <div className="text-center">
                            <div className="text-4xl mb-4">🎵</div>
                            <audio src={preview} controls />
                        </div>
                    )}
                    {preview && (
                        <button onClick={() => { setFile(null); setPreview(null); }} className="absolute top-2 right-2 bg-black/50 hover:bg-black/70 text-white p-2 rounded-full">✕</button>
                    )}
                </div>

                <div className="mt-4 space-y-2">
                    <textarea 
                        value={prompt}
                        onChange={(e) => setPrompt(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-700 rounded-lg p-3 text-sm text-white focus:outline-none"
                        placeholder={fileType === 'audio' ? "Ex: Transcribe this audio..." : "Ask questions about this media..."}
                    />
                    <button 
                        onClick={handleAnalyze}
                        disabled={loading || !preview}
                        className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-3 rounded-lg disabled:opacity-50 transition-colors">
                        {loading ? 'Analyzing...' : 'Run Analysis'}
                    </button>
                </div>
            </div>
        </div>

        <div className="w-1/2 bg-slate-900 rounded-2xl border border-slate-700 p-6 flex flex-col">
            <h2 className="text-xl font-bold text-white mb-4">Gemini Analysis</h2>
            <div className="flex-1 bg-slate-950 rounded-xl p-6 overflow-y-auto font-mono text-sm text-slate-300 leading-relaxed">
                {response ? response : <span className="text-slate-600 italic">Analysis results will appear here...</span>}
            </div>
        </div>
    </div>
  );
};

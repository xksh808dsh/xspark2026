import React, { useEffect, useRef, useState } from 'react';
import { connectLiveSession } from '../services/geminiService';
import { base64ToFloat32, createBlob } from '../utils/audioUtils';
import { LiveServerMessage } from '@google/genai';

export const LiveSpace: React.FC = () => {
  const [connected, setConnected] = useState(false);
  const [isTalking, setIsTalking] = useState(false);
  const [logs, setLogs] = useState<string[]>([]);
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sessionRef = useRef<Promise<any> | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const inputContextRef = useRef<AudioContext | null>(null);
  const nextStartTimeRef = useRef<number>(0);

  const addLog = (msg: string) => setLogs(prev => [...prev.slice(-4), msg]);

  const startSession = async () => {
    try {
      addLog("Initializing AudioContext...");
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      const ac = new AudioContextClass({ sampleRate: 24000 });
      audioContextRef.current = ac;
      
      const ic = new AudioContextClass({ sampleRate: 16000 });
      inputContextRef.current = ic;

      addLog("Requesting Microphone...");
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

      addLog("Connecting to Gemini Live...");
      sessionRef.current = connectLiveSession(
        () => {
          setConnected(true);
          addLog("Connected! Start speaking.");
          
          // Setup Input Stream
          const source = ic.createMediaStreamSource(stream);
          const processor = ic.createScriptProcessor(4096, 1, 1);
          
          processor.onaudioprocess = (e) => {
            const inputData = e.inputBuffer.getChannelData(0);
            const blob = createBlob(inputData);
            sessionRef.current?.then(session => {
                session.sendRealtimeInput({ media: blob });
            });
          };
          
          source.connect(processor);
          processor.connect(ic.destination);
        },
        async (msg: LiveServerMessage) => {
           // Handle Audio Output
           const audioData = msg.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
           if (audioData) {
             setIsTalking(true);
             const float32 = base64ToFloat32(audioData);
             const buffer = ac.createBuffer(1, float32.length, 24000);
             buffer.getChannelData(0).set(float32);
             
             const source = ac.createBufferSource();
             source.buffer = buffer;
             source.connect(ac.destination);
             
             const currentTime = ac.currentTime;
             const startTime = Math.max(currentTime, nextStartTimeRef.current);
             source.start(startTime);
             nextStartTimeRef.current = startTime + buffer.duration;
             
             source.onended = () => {
                if (ac.currentTime >= nextStartTimeRef.current) {
                    setIsTalking(false);
                }
             };
           }
           
           if (msg.serverContent?.turnComplete) {
             setIsTalking(false);
           }
        },
        () => {
           setConnected(false);
           addLog("Session Closed");
        },
        (err) => {
           console.error(err);
           addLog("Error: " + err.message);
        }
      );

    } catch (e: any) {
      addLog("Failed to start: " + e.message);
    }
  };

  const stopSession = () => {
    // Since we don't have direct access to 'close' on the promise, we rely on page refresh or 
    // simply stopping audio contexts in this simple demo structure. 
    // Ideally, we'd store the session object resolved from the promise.
    // For this implementation, we'll reload to clear state cleanly or just stop contexts.
    audioContextRef.current?.close();
    inputContextRef.current?.close();
    setConnected(false);
    window.location.reload(); 
  };

  return (
    <div className="flex flex-col h-full bg-slate-900 rounded-2xl overflow-hidden relative shadow-2xl border border-slate-700">
      <div className="absolute inset-0 flex items-center justify-center opacity-10 pointer-events-none">
         {/* Visualizer Background Placeholder */}
         <div className={`w-96 h-96 rounded-full blur-3xl transition-colors duration-1000 ${isTalking ? 'bg-blue-500' : 'bg-slate-700'}`}></div>
      </div>

      <div className="z-10 flex flex-col items-center justify-center h-full space-y-8 p-8">
        <div className="text-center space-y-2">
            <h2 className="text-4xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-indigo-400">
                Gemini Live
            </h2>
            <p className="text-slate-400">Real-time, low-latency conversational AI</p>
        </div>

        <div className={`relative w-48 h-48 rounded-full flex items-center justify-center transition-all duration-300 ${isTalking ? 'scale-110 shadow-[0_0_50px_rgba(59,130,246,0.5)]' : 'scale-100'}`}>
            <div className={`absolute inset-0 rounded-full border-4 ${connected ? 'border-blue-500/30' : 'border-slate-700'} animate-[spin_10s_linear_infinite]`}></div>
            <div className={`w-40 h-40 rounded-full flex items-center justify-center bg-slate-800 ${connected ? 'text-blue-400' : 'text-slate-600'}`}>
                <svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/>
                    <path d="M19 10v2a7 7 0 0 1-14 0v-2"/>
                    <line x1="12" x2="12" y1="19" y2="22"/>
                </svg>
            </div>
        </div>

        <button
          onClick={connected ? stopSession : startSession}
          className={`px-8 py-4 rounded-full font-bold text-lg transition-all transform hover:scale-105 active:scale-95 ${
            connected 
              ? 'bg-red-500/20 text-red-400 border border-red-500/50 hover:bg-red-500/30' 
              : 'bg-blue-600 text-white shadow-lg hover:bg-blue-500'
          }`}
        >
          {connected ? 'End Session' : 'Start Conversation'}
        </button>

        <div className="h-32 w-full max-w-md overflow-y-auto bg-slate-950/50 rounded-xl p-4 text-xs font-mono text-slate-500 border border-slate-800">
            {logs.map((l, i) => <div key={i}>{l}</div>)}
        </div>
      </div>
    </div>
  );
};

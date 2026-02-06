
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality, Type, FunctionDeclaration } from '@google/genai';

interface VoiceInterfaceProps {
  onSearchTrigger: (symbol: string) => void;
  isSearching: boolean;
}

// Audio Utilities as per Gemini Live API requirements
function encode(bytes: Uint8Array) {
  let binary = '';
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function decode(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

const performSearchTool: FunctionDeclaration = {
  name: 'perform_search',
  description: 'Triggers a search and analysis for a specific stock, cryptocurrency, or fiat currency ticker.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      symbol: {
        type: Type.STRING,
        description: 'The asset symbol or ticker to analyze (e.g., AAPL, BTC, EUR/USD).',
      },
    },
    required: ['symbol'],
  },
};

const VoiceInterface: React.FC<VoiceInterfaceProps> = ({ onSearchTrigger, isSearching }) => {
  const [isActive, setIsActive] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [rms, setRms] = useState(0); 
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  
  const sessionRef = useRef<any>(null);
  const inputAudioCtxRef = useRef<AudioContext | null>(null);
  const outputAudioCtxRef = useRef<AudioContext | null>(null);
  const nextStartTimeRef = useRef(0);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());

  const cleanup = useCallback(() => {
    if (sessionRef.current) {
      sessionRef.current.close();
      sessionRef.current = null;
    }
    sourcesRef.current.forEach(s => {
      try { s.stop(); } catch (e) {}
    });
    sourcesRef.current.clear();
    if (inputAudioCtxRef.current) inputAudioCtxRef.current.close();
    if (outputAudioCtxRef.current) outputAudioCtxRef.current.close();
    inputAudioCtxRef.current = null;
    outputAudioCtxRef.current = null;
    setIsActive(false);
    setIsConnecting(false);
    setRms(0);
  }, []);

  const toggleConnection = async () => {
    if (isActive) {
      cleanup();
      return;
    }

    setErrorMessage(null);
    setIsConnecting(true);

    try {
      // 1. Ensure API Key is selected (Mandatory for Live/Advanced models in this environment)
      if (typeof (window as any).aistudio?.hasSelectedApiKey === 'function') {
        const hasKey = await (window as any).aistudio.hasSelectedApiKey();
        if (!hasKey) {
          await (window as any).aistudio.openSelectKey();
          // Assume success after trigger as per instructions
        }
      }

      // 2. Request Microphone Access
      let stream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      } catch (micError: any) {
        if (micError.name === 'NotAllowedError' || micError.name === 'PermissionDeniedError') {
          throw new Error("Microphone access denied. Please allow microphone permissions in your browser settings.");
        }
        throw micError;
      }

      // 3. Initialize Gemini Live Session strictly with process.env.API_KEY
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      
      inputAudioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      outputAudioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });

      const sessionPromise = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-12-2025',
        callbacks: {
          onopen: () => {
            setIsActive(true);
            setIsConnecting(false);
            
            const source = inputAudioCtxRef.current!.createMediaStreamSource(stream);
            const scriptProcessor = inputAudioCtxRef.current!.createScriptProcessor(4096, 1, 1);
            
            scriptProcessor.onaudioprocess = (e) => {
              const inputData = e.inputBuffer.getChannelData(0);
              
              // Visualizer feedback
              let sum = 0;
              for (let i = 0; i < inputData.length; i++) sum += inputData[i] * inputData[i];
              setRms(Math.sqrt(sum / inputData.length));

              const int16 = new Int16Array(inputData.length);
              for (let i = 0; i < inputData.length; i++) int16[i] = inputData[i] * 32768;
              
              const pcmBlob = {
                data: encode(new Uint8Array(int16.buffer)),
                mimeType: 'audio/pcm;rate=16000',
              };

              sessionPromise.then((session) => {
                session.sendRealtimeInput({ media: pcmBlob });
              }).catch(e => console.error("Stream error:", e));
            };

            source.connect(scriptProcessor);
            scriptProcessor.connect(inputAudioCtxRef.current!.destination);
          },
          onmessage: async (message: LiveServerMessage) => {
            if (message.toolCall) {
              for (const fc of message.toolCall.functionCalls) {
                if (fc.name === 'perform_search') {
                  const symbol = (fc.args as any).symbol;
                  onSearchTrigger(symbol);
                  
                  sessionPromise.then((session) => {
                    session.sendToolResponse({
                      functionResponses: {
                        id: fc.id,
                        name: fc.name,
                        response: { result: `Initiated AiSpotOn analysis for ${symbol}` },
                      }
                    });
                  });
                }
              }
            }

            const base64Audio = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
            if (base64Audio && outputAudioCtxRef.current) {
              const ctx = outputAudioCtxRef.current;
              nextStartTimeRef.current = Math.max(nextStartTimeRef.current, ctx.currentTime);
              
              const audioBuffer = await decodeAudioData(decode(base64Audio), ctx, 24000, 1);
              const sourceNode = ctx.createBufferSource();
              sourceNode.buffer = audioBuffer;
              sourceNode.connect(ctx.destination);
              sourceNode.addEventListener('ended', () => sourcesRef.current.delete(sourceNode));
              
              sourceNode.start(nextStartTimeRef.current);
              nextStartTimeRef.current += audioBuffer.duration;
              sourcesRef.current.add(sourceNode);
            }

            if (message.serverContent?.interrupted) {
              sourcesRef.current.forEach(s => {
                try { s.stop(); } catch (e) {}
              });
              sourcesRef.current.clear();
              nextStartTimeRef.current = 0;
            }
          },
          onerror: (e: any) => {
            console.error('Live API Error:', e);
            setErrorMessage("Session failed. Please check your API key and connection.");
            cleanup();
          },
          onclose: () => cleanup(),
        },
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } },
          },
          tools: [{ functionDeclarations: [performSearchTool] }],
          systemInstruction: "You are the AiSpotOn Voice Assistant. You help users analyze stocks and assets. Use the perform_search tool whenever a user asks to see or analyze a ticker. Speak like a professional terminal assistant.",
        },
      });

      sessionRef.current = await sessionPromise;
    } catch (err: any) {
      console.error('Voice Terminal initialization error:', err);
      setErrorMessage(err.message || "Failed to initialize Voice Terminal.");
      setIsConnecting(false);
      cleanup();
    }
  };

  useEffect(() => {
    return () => cleanup();
  }, [cleanup]);

  return (
    <div className="flex items-center gap-3">
      {errorMessage && !isActive && (
        <div className="absolute top-12 right-0 bg-rose-500 text-white text-[10px] font-bold px-3 py-1.5 rounded shadow-xl animate-bounce whitespace-nowrap z-50">
          {errorMessage}
        </div>
      )}

      {isActive && (
        <div className="flex items-center gap-1.5 h-6 px-3 bg-blue-500/10 border border-blue-500/20 rounded-full animate-in fade-in zoom-in duration-300">
          <div 
            className="w-1 bg-blue-400 rounded-full transition-all duration-75" 
            style={{ height: `${Math.min(100, rms * 1000)}%` }} 
          />
          <div 
            className="w-1 bg-blue-500 rounded-full transition-all duration-75" 
            style={{ height: `${Math.min(100, rms * 1500)}%` }} 
          />
          <div 
            className="w-1 bg-blue-400 rounded-full transition-all duration-75" 
            style={{ height: `${Math.min(100, rms * 800)}%` }} 
          />
          <span className="text-[9px] font-black text-blue-400 uppercase tracking-widest ml-1">Terminal Link Active</span>
        </div>
      )}
      
      <button
        type="button"
        onClick={toggleConnection}
        disabled={isConnecting}
        className={`relative group flex items-center justify-center h-10 w-10 rounded-full border transition-all duration-500 ${
          isActive 
            ? 'bg-rose-500/20 border-rose-500 text-rose-400 shadow-[0_0_20px_rgba(244,63,94,0.3)]' 
            : 'bg-zinc-900 border-zinc-800 text-zinc-500 hover:text-blue-400 hover:border-blue-500/50'
        }`}
        title={isActive ? "Deactivate Voice Link" : "Activate AI Voice Search"}
      >
        {isConnecting ? (
          <div className="w-4 h-4 border-2 border-zinc-500 border-t-blue-500 rounded-full animate-spin" />
        ) : (
          <svg className={`w-5 h-5 transition-transform ${isActive ? 'scale-110' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            {isActive ? (
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            ) : (
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
            )}
          </svg>
        )}
        
        {isActive && (
          <span className="absolute inset-0 rounded-full border border-rose-500 animate-ping opacity-20" />
        )}
      </button>
    </div>
  );
};

export default VoiceInterface;

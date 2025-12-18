import React, { useState, useEffect } from 'react';
import { Mic, Loader2 } from 'lucide-react';

interface VoiceInputProps {
  onResult: (text: string) => void;
}

const VoiceInput: React.FC<VoiceInputProps> = ({ onResult }) => {
  const [isListening, setIsListening] = useState(false);
  const [isSupported, setIsSupported] = useState(true);

  useEffect(() => {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      setIsSupported(false);
    }
  }, []);

  const startListening = () => {
    if (!isSupported) {
      alert("Seu navegador não suporta reconhecimento de voz.");
      return;
    }

    setIsListening(true);
    
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    
    recognition.lang = 'pt-BR';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    recognition.onresult = (event: any) => {
      const text = event.results[0][0].transcript;
      const cleanText = text.replace(/quero a música|tocar|cifra de/gi, '').trim();
      onResult(cleanText);
      setIsListening(false);
    };

    recognition.onerror = () => {
      setIsListening(false);
      // Don't alert immediately on 'no-speech' errors to avoid spam
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognition.start();
  };

  if (!isSupported) return null;

  return (
    <div className="flex flex-col items-center justify-center py-6">
      <div className="relative group">
        {/* Pulsing rings */}
        <div className={`absolute inset-0 bg-indigo-500 rounded-full blur-xl opacity-20 group-hover:opacity-40 transition-opacity duration-500 ${isListening ? 'animate-pulse' : ''}`}></div>
        
        {isListening && (
           <>
            <div className="absolute inset-[-10px] border-2 border-indigo-500/30 rounded-full animate-ping"></div>
            <div className="absolute inset-[-20px] border border-indigo-500/10 rounded-full animate-pulse"></div>
           </>
        )}

        <button
          onClick={startListening}
          className={`
            relative z-10 w-24 h-24 flex items-center justify-center rounded-full shadow-2xl transition-all duration-300 transform
            ${isListening 
              ? 'bg-gradient-to-br from-red-500 to-pink-600 scale-110 shadow-red-500/50' 
              : 'bg-gradient-to-br from-indigo-600 to-violet-600 hover:scale-105 shadow-indigo-500/40 hover:shadow-indigo-500/60'
            }
          `}
        >
          {isListening ? (
            <Loader2 className="w-10 h-10 text-white animate-spin" />
          ) : (
            <Mic className="w-10 h-10 text-white" />
          )}
        </button>
      </div>
      
      <p className={`mt-4 font-semibold text-sm transition-colors ${isListening ? 'text-red-500 animate-pulse' : 'text-slate-400'}`}>
        {isListening ? 'Ouvindo...' : 'Toque para falar'}
      </p>
    </div>
  );
};

export default VoiceInput;
import React, { useState, useRef, useEffect } from 'react';
import { ChatMessage, Song } from '../types';
import { sendChatMessage } from '../services/geminiService';
import { getSettings } from '../services/storageService';
import VoiceInput from './VoiceInput';
import Button from './Button';
import { Send, ChevronLeft, Music, Play, Loader2 } from 'lucide-react';

interface ChatAssistantProps {
  onBack: () => void;
  onApplySong: (song: Song) => void;
  currentSong?: Song | null;
}

const ChatAssistant: React.FC<ChatAssistantProps> = ({ onBack, onApplySong, currentSong }) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'model',
      text: currentSong 
        ? `Olá! Estou vendo a cifra de "${currentSong.title}". O que deseja ajustar? Posso transpor, simplificar ou corrigir a letra.`
        : 'Olá! Cole uma cifra aqui, ou peça uma música e eu ajudo a ajustar.',
      timestamp: Date.now()
    }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [knownChords, setKnownChords] = useState<string[]>([]);

  useEffect(() => {
    // Load known chords for strict adaptation
    const settings = getSettings();
    setKnownChords(settings.knownChords);

    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = async (text: string = input) => {
    if (!text.trim()) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      text: text,
      timestamp: Date.now()
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);

    try {
      // Pass knownChords to the service
      const response = await sendChatMessage(messages, text, currentSong, knownChords);
      
      const modelMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        text: response.text,
        suggestedSong: response.suggestedSong ? {
          ...response.suggestedSong,
          id: Date.now().toString(), // Temp ID
          createdAt: Date.now(),
          difficulty: 'adapted' // Default for chat edits
        } : undefined,
        timestamp: Date.now()
      };

      setMessages(prev => [...prev, modelMsg]);
    } catch (error) {
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-slate-50">
      {/* Header */}
      <div className="flex items-center p-4 bg-white shadow-sm sticky top-0 z-10 shrink-0">
        <button onClick={onBack} className="p-2 text-slate-600 hover:bg-slate-100 rounded-full mr-2">
          <ChevronLeft className="w-6 h-6" />
        </button>
        <div>
           <h2 className="text-xl font-bold text-slate-800">Assistente IA</h2>
           <p className="text-xs text-slate-500">{currentSong ? `Ajustando: ${currentSong.title}` : 'Nova conversa'}</p>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 pb-24" ref={scrollRef}>
        {messages.map((msg) => (
          <div 
            key={msg.id} 
            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div className={`
              max-w-[85%] p-4 rounded-2xl shadow-sm text-sm sm:text-base whitespace-pre-wrap
              ${msg.role === 'user' 
                ? 'bg-indigo-600 text-white rounded-tr-none' 
                : 'bg-white text-slate-700 border border-slate-200 rounded-tl-none'
              }
            `}>
              {/* Clean up JSON block from display if it's too raw, usually we just show the text explanation */}
              {msg.text.replace(/```json[\s\S]*?```/g, 'Preparei a cifra abaixo:')}
              
              {msg.suggestedSong && (
                <div className="mt-3 bg-slate-50 border border-slate-200 rounded-xl p-3 overflow-hidden">
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-10 h-10 bg-teal-100 text-teal-600 rounded-lg flex items-center justify-center shrink-0">
                      <Music className="w-5 h-5" />
                    </div>
                    <div className="overflow-hidden">
                      <p className="font-bold text-slate-800 truncate">{msg.suggestedSong.title}</p>
                      <p className="text-xs text-slate-500 truncate">{msg.suggestedSong.artist}</p>
                    </div>
                  </div>
                  <Button 
                    variant="secondary" 
                    fullWidth 
                    onClick={() => onApplySong(msg.suggestedSong!)}
                    className="text-sm py-2"
                  >
                    <Play className="w-4 h-4" /> Visualizar e Tocar
                  </Button>
                </div>
              )}
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="flex justify-start">
             <div className="bg-white p-4 rounded-2xl rounded-tl-none shadow-sm border border-slate-200">
               <Loader2 className="w-5 h-5 animate-spin text-indigo-500" />
             </div>
          </div>
        )}
      </div>

      {/* Input */}
      <div className="p-4 bg-white border-t border-slate-200 shrink-0 mb-safe">
        <div className="flex items-end gap-2">
          <div className="mb-1">
             <VoiceInput onResult={(text) => handleSend(text)} />
          </div>
          
          <div className="flex-1 relative">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if(e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              placeholder={currentSong ? "Ex: Transpor para meus acordes..." : "Cole sua cifra ou digite..."}
              className="w-full pl-4 pr-12 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none resize-none max-h-32 min-h-[50px] bg-slate-50"
              rows={1}
            />
            <button 
              onClick={() => handleSend()}
              disabled={!input.trim() || isLoading}
              className="absolute right-2 bottom-2 p-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 disabled:hover:bg-indigo-600 transition-colors"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ChatAssistant;
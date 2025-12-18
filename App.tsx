import React, { useState, useEffect } from 'react';
import { ViewState, Difficulty, Song, SearchResult } from './types';
import { generateSong, searchForSongs } from './services/geminiService';
import { getSettings, saveSongToHistory } from './services/storageService';
import VoiceInput from './components/VoiceInput';
import Button from './components/Button';
import ChordSelector from './components/ChordSelector';
import SongDisplay from './components/SongDisplay';
import Library from './components/Library';
import ChatAssistant from './components/ChatAssistant';
import SearchResults from './components/SearchResults';
import Tuner from './components/Tuner';
import { Music, Settings, Search, Loader2, BookOpen, MessageSquareText, Mic2, Sparkles, Zap, Layers, Home, HelpCircle, Youtube, Phone, Save, Mic, Library as LibraryIcon, Guitar, Bell } from 'lucide-react';

export default function App() {
  const [view, setView] = useState<ViewState>('HOME');
  const [showSplash, setShowSplash] = useState(true); // Splash Screen State
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDifficulty, setSelectedDifficulty] = useState<Difficulty>(Difficulty.ADAPTED);
  const [currentSong, setCurrentSong] = useState<Song | null>(null);
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState('');

  // Check if user has already seen splash
  useEffect(() => {
    const hasSeenSplash = localStorage.getItem('violao_toca_facil_seen_splash');
    if (hasSeenSplash) {
      setShowSplash(false);
    }
  }, []);

  const handleCloseSplash = async () => {
    // 1. Trigger permission request explicitly when user clicks
    try {
      // This forces the browser prompt to appear NOW, not before
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      
      // Stop the stream immediately, we only wanted to get the "Allow" grant saved
      stream.getTracks().forEach(track => track.stop());
    } catch (error) {
      console.warn("Permissão de microfone negada ou fechada:", error);
      // We continue to the app even if denied, so the user isn't stuck
    }

    // 2. Close splash and save preference
    localStorage.setItem('violao_toca_facil_seen_splash', 'true');
    setShowSplash(false);
  };

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;

    setIsLoading(true);
    setLoadingMessage('Buscando músicas...');
    try {
      const results = await searchForSongs(searchQuery);
      setSearchResults(results);
      setView('SEARCH_RESULTS');
    } catch (error) {
      alert("Erro ao buscar músicas. Tente novamente.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectSong = async (result: SearchResult) => {
    setIsLoading(true);
    setLoadingMessage(`Criando a cifra perfeita para ${result.title}...`);
    try {
      const settings = getSettings();
      const songData = await generateSong(result.title, result.artist, selectedDifficulty, settings.knownChords);
      
      const newSong: Song = {
        id: Date.now().toString(),
        title: songData.title,
        artist: songData.artist,
        content: songData.content,
        difficulty: selectedDifficulty,
        createdAt: Date.now(),
        originalKey: songData.originalKey,
        strummingPattern: songData.strummingPattern,
        rhythmName: songData.rhythmName
      };

      // AUTOMATICALLY SAVE TO HISTORY
      saveSongToHistory(newSong);

      setCurrentSong(newSong);
      setView('SONG_DISPLAY');
    } catch (error) {
      alert(error instanceof Error ? error.message : "Erro ao gerar cifra");
    } finally {
      setIsLoading(false);
    }
  };

  const handleApplySongFromChat = (song: Song) => {
    // AUTOMATICALLY SAVE TO HISTORY
    saveSongToHistory(song);
    
    setCurrentSong(song);
    setView('SONG_DISPLAY');
  };

  const openLink = (url: string) => {
    window.open(url, '_blank');
  };

  // --- SPLASH SCREEN RENDER ---
  if (showSplash) {
    return (
      <div className="absolute inset-0 z-50 bg-gradient-to-br from-indigo-600 to-violet-700 flex flex-col items-center justify-center p-6 text-white overflow-hidden">
         {/* Background Circles */}
         <div className="absolute top-[-20%] right-[-20%] w-[80%] h-[60%] rounded-full bg-white/10 blur-3xl pointer-events-none"></div>
         <div className="absolute bottom-[-10%] left-[-10%] w-[60%] h-[40%] rounded-full bg-teal-400/10 blur-3xl pointer-events-none"></div>

         <div className="relative z-10 w-full max-w-sm bg-white/10 backdrop-blur-md border border-white/20 rounded-3xl p-8 shadow-2xl">
            <div className="flex flex-col items-center mb-6">
               <div className="w-20 h-20 bg-white rounded-3xl flex items-center justify-center shadow-lg mb-4 animate-bounce">
                  <Bell className="w-10 h-10 text-indigo-600" />
               </div>
               <h1 className="text-2xl font-black text-center leading-tight">
                 Permissão necessária
               </h1>
            </div>

            <div className="space-y-5 mb-8 text-center">
               <p className="text-base text-white font-medium leading-relaxed">
                 Para que o <strong>Violão Toca Fácil</strong> funcione corretamente, o navegador vai pedir permissão para acessar o microfone.
               </p>
               
               <div className="bg-indigo-900/40 p-4 rounded-xl border border-indigo-400/30">
                 <p className="text-xs text-indigo-100 leading-relaxed font-medium">
                   🔒 Esse acesso é usado apenas para recursos do aplicativo e <span className="underline decoration-indigo-300 decoration-2">não grava nem armazena sua voz</span>.
                 </p>
               </div>

               <p className="text-sm text-white/90 font-medium leading-relaxed bg-white/10 p-3 rounded-lg">
                 Na próxima tela, clique em <br/>
                 <span className="font-black text-white bg-indigo-500 px-2 py-0.5 rounded text-xs uppercase tracking-wider mx-1 shadow-sm">Allow</span> 
                 ou 
                 <span className="font-black text-white bg-indigo-500 px-2 py-0.5 rounded text-xs uppercase tracking-wider mx-1 shadow-sm">Permitir</span>
                 <br/>para continuar usando o aplicativo normalmente.
               </p>
            </div>

            <Button onClick={handleCloseSplash} fullWidth className="bg-white text-indigo-700 hover:bg-indigo-50 border-0 h-14 text-lg shadow-xl font-black uppercase tracking-wide transform hover:scale-[1.02] transition-transform">
              👉 Claro, vamos lá
            </Button>
         </div>
      </div>
    );
  }

  const renderHome = () => (
    <div className="flex flex-col h-full overflow-hidden relative font-sans">
      {/* Background Decor */}
      <div className="absolute top-[-20%] right-[-20%] w-[80%] h-[60%] rounded-full bg-indigo-400/10 blur-3xl pointer-events-none"></div>
      <div className="absolute bottom-[-10%] left-[-10%] w-[60%] h-[40%] rounded-full bg-teal-400/10 blur-3xl pointer-events-none"></div>

      {/* Main Scrollable Content */}
      <div className="flex-1 overflow-y-auto p-6 pb-32 flex flex-col no-scrollbar">
        
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
             <div className="w-12 h-12 bg-gradient-to-br from-indigo-600 to-violet-600 rounded-2xl flex items-center justify-center shadow-lg shadow-indigo-200">
                <Music className="w-6 h-6 text-white" />
             </div>
             <div>
               <h1 className="text-2xl font-black text-slate-900 leading-none tracking-tight">Violão<br/>Toca Fácil</h1>
             </div>
          </div>
          <button 
             onClick={() => setView('CHORD_SELECTOR')}
             className="text-xs font-bold bg-indigo-50 text-indigo-600 px-3 py-2 rounded-xl border border-indigo-100 hover:bg-indigo-100 transition-colors flex items-center gap-2"
          >
             <Settings className="w-4 h-4" /> 
             Meus Acordes
          </button>
        </div>

        {/* Hero Section (Voice) */}
        <div className="flex flex-col items-center justify-center mb-8 relative">
          <VoiceInput onResult={(text) => setSearchQuery(text)} />
        </div>

        {/* SEARCH SECTION GROUP */}
        <div className="flex flex-col gap-3 mb-8">
          {/* Input */}
          <div className="relative group w-full">
            <input
              type="text"
              dir="ltr" 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  handleSearch();
                }
              }}
              placeholder="Digite o nome da música..."
              className="w-full pl-14 pr-4 py-5 text-lg bg-white rounded-3xl border-2 border-slate-100 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 outline-none transition-all shadow-sm group-hover:shadow-md text-slate-700 placeholder-slate-300 font-bold text-left"
              style={{ direction: 'ltr', unicodeBidi: 'normal', textAlign: 'left' }}
              autoComplete="off"
              spellCheck="false"
            />
            <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-300 group-hover:text-indigo-500 transition-colors w-6 h-6" />
          </div>

          {/* Button Positioned Immediately Below Input */}
          <Button 
            onClick={handleSearch} 
            disabled={!searchQuery || isLoading} 
            fullWidth
            className="h-16 text-xl rounded-3xl shadow-indigo-500/20"
          >
            {isLoading ? (
              <><Loader2 className="animate-spin w-6 h-6" /> Buscando...</>
            ) : (
              'Gerar Cifra Mágica'
            )}
          </Button>
        </div>

        {/* Difficulty Selector */}
        <div className="flex flex-col gap-3 mb-6">
            <label className="text-base font-bold text-slate-800 px-2">Escolha o Nível</label>
            
            {/* Main "Super Fácil" Button */}
            <button
              onClick={() => setSelectedDifficulty(Difficulty.ADAPTED)}
              className={`
                relative flex flex-col items-center justify-center p-6 rounded-3xl border-2 transition-all duration-300 w-full
                ${selectedDifficulty === Difficulty.ADAPTED
                  ? 'bg-indigo-600 border-indigo-600 shadow-xl shadow-indigo-300 scale-[1.02]' 
                  : 'bg-white border-slate-200 text-slate-400 hover:border-indigo-300'}
              `}
            >
              <div className="flex items-center gap-3 mb-2">
                  <div className={`p-2 rounded-full ${selectedDifficulty === Difficulty.ADAPTED ? 'bg-white/20 text-white' : 'bg-indigo-50 text-indigo-500'}`}>
                    <Layers className="w-6 h-6" />
                  </div>
                  <span className={`text-2xl font-black ${selectedDifficulty === Difficulty.ADAPTED ? 'text-white' : 'text-slate-800'}`}>
                    Super Fácil
                  </span>
              </div>
              <div className={`text-sm font-medium px-4 py-1 rounded-full ${selectedDifficulty === Difficulty.ADAPTED ? 'bg-white/20 text-indigo-50' : 'bg-slate-100 text-slate-500'}`}>
                  - Usando Seus Acordes -
              </div>
              {selectedDifficulty === Difficulty.ADAPTED && (
                <div className="absolute top-4 right-4 w-3 h-3 rounded-full bg-green-400 animate-pulse shadow-[0_0_10px_#4ade80]" />
              )}
            </button>

            {/* Secondary Buttons (Medium & Difficult) */}
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => setSelectedDifficulty(Difficulty.SIMPLIFIED)}
                className={`
                  flex flex-col items-center justify-center p-4 rounded-2xl border-2 transition-all duration-200
                  ${selectedDifficulty === Difficulty.SIMPLIFIED
                    ? 'bg-green-50 border-green-500 shadow-lg shadow-green-100' 
                    : 'bg-white border-slate-200 hover:bg-slate-50'}
                `}
              >
                <Sparkles className={`w-5 h-5 mb-1 ${selectedDifficulty === Difficulty.SIMPLIFIED ? 'text-green-600' : 'text-slate-400'}`} />
                <span className={`font-bold ${selectedDifficulty === Difficulty.SIMPLIFIED ? 'text-green-700' : 'text-slate-600'}`}>Médio</span>
              </button>

              <button
                onClick={() => setSelectedDifficulty(Difficulty.ORIGINAL)}
                className={`
                  flex flex-col items-center justify-center p-4 rounded-2xl border-2 transition-all duration-200
                  ${selectedDifficulty === Difficulty.ORIGINAL
                    ? 'bg-orange-50 border-orange-500 shadow-lg shadow-orange-100' 
                    : 'bg-white border-slate-200 hover:bg-slate-50'}
                `}
              >
                <Zap className={`w-5 h-5 mb-1 ${selectedDifficulty === Difficulty.ORIGINAL ? 'text-orange-600' : 'text-slate-400'}`} />
                <span className={`font-bold ${selectedDifficulty === Difficulty.ORIGINAL ? 'text-orange-700' : 'text-slate-600'}`}>Difícil</span>
              </button>
            </div>
        </div>
        
        {/* Tools Section (Library & Tuner) */}
        <div className="grid grid-cols-2 gap-3 mb-6">
           <button 
             onClick={() => setView('LIBRARY')}
             className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 hover:border-indigo-200 hover:shadow-md transition-all flex flex-col items-center gap-2 group"
           >
              <div className="w-12 h-12 rounded-full bg-indigo-50 text-indigo-500 flex items-center justify-center group-hover:scale-110 transition-transform">
                 <LibraryIcon className="w-6 h-6" />
              </div>
              <span className="font-bold text-slate-700">Biblioteca</span>
           </button>

           <button 
             onClick={() => setView('TUNER')}
             className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 hover:border-teal-200 hover:shadow-md transition-all flex flex-col items-center gap-2 group"
           >
              <div className="w-12 h-12 rounded-full bg-teal-50 text-teal-500 flex items-center justify-center group-hover:scale-110 transition-transform">
                 <Guitar className="w-6 h-6" />
              </div>
              <span className="font-bold text-slate-700">Afinador</span>
           </button>
        </div>

        {/* Big Chat Button */}
        <button 
            onClick={() => { setCurrentSong(null); setView('CHAT'); }}
            className="w-full relative group overflow-hidden p-1 rounded-3xl bg-gradient-to-r from-purple-500 to-pink-500 shadow-xl shadow-purple-200 mb-6"
        >
            <div className="relative bg-white rounded-[20px] p-4 flex items-center justify-between transition-transform group-hover:scale-[0.99]">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-purple-100 text-purple-600 flex items-center justify-center">
                  <MessageSquareText className="w-7 h-7" />
                </div>
                <div className="text-left">
                  <h3 className="text-lg font-bold text-slate-800">Assistente IA</h3>
                  <p className="text-xs text-slate-500 font-medium">Peça ajustes ou correções</p>
                </div>
              </div>
              <div className="bg-purple-50 p-2 rounded-full">
                <Sparkles className="w-5 h-5 text-purple-400" />
              </div>
            </div>
        </button>

        {/* Support and Learn Links */}
        <div className="grid grid-cols-2 gap-3">
          <button 
            onClick={() => openLink('https://wa.me/5554991879221')}
            className="flex items-center justify-center gap-2 p-3 bg-green-50 text-green-700 rounded-2xl border border-green-200 font-bold text-sm hover:bg-green-100 transition-colors"
          >
            <Phone className="w-4 h-4" /> Suporte
          </button>
          <button 
            onClick={() => openLink('https://youtu.be/QpzD3XMOa8s')}
            className="flex items-center justify-center gap-2 p-3 bg-red-50 text-red-700 rounded-2xl border border-red-200 font-bold text-sm hover:bg-red-100 transition-colors"
          >
            <Youtube className="w-4 h-4" /> Aprenda a usar
          </button>
        </div>

      </div>
    </div>
  );

  // VIEW ROUTER
  switch (view) {
    case 'HOME':
      return renderHome();
    case 'SEARCH_RESULTS':
      return (
        <SearchResults 
          results={searchResults} 
          onSelect={handleSelectSong} 
          onBack={() => setView('HOME')}
          isLoading={isLoading}
        />
      );
    case 'SONG_DISPLAY':
      return currentSong ? (
        <SongDisplay 
          song={currentSong} 
          onBack={() => setView('HOME')} 
          onOpenChat={() => setView('CHAT')}
        />
      ) : null;
    case 'CHORD_SELECTOR':
      return <ChordSelector onBack={() => setView('HOME')} />;
    case 'LIBRARY':
      return <Library onSelectSong={(song) => { setCurrentSong(song); setView('SONG_DISPLAY'); }} onBack={() => setView('HOME')} />;
    case 'CHAT':
      return (
          <ChatAssistant 
              onBack={() => setView('HOME')} 
              onApplySong={handleApplySongFromChat}
              currentSong={currentSong}
          />
      );
    case 'TUNER':
      return <Tuner onBack={() => setView('HOME')} />;
    default:
      return renderHome();
  }
}
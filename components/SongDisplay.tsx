import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Song, ScrollSettings } from '../types';
import { Play, Pause, ChevronLeft, MessageCircle, ExternalLink, Heart, Type, Minus, Plus, Music2, Maximize2, Minimize2, ArrowRight } from 'lucide-react';
import { SCROLL_SPEEDS } from '../constants';
import { saveSongToLibrary, getLibrary, deleteSongFromLibrary } from '../services/storageService';

interface SongDisplayProps {
  song: Song;
  onBack: () => void;
  onOpenChat: () => void;
}

const CHORD_REGEX = /\b[A-G][#b]?(?:m|maj|min|dim|aug|sus|add|5|6|7|9|11|13|M)*(?:\/[A-G][#b]?)?\b/g;

const SongDisplay: React.FC<SongDisplayProps> = ({ song, onBack, onOpenChat }) => {
  const [scrollSettings, setScrollSettings] = useState<ScrollSettings>({
    isPlaying: false,
    speed: 3
  });
  const [showScrollControls, setShowScrollControls] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [fontSize, setFontSize] = useState(16);
  const [isFocusMode, setIsFocusMode] = useState(false);
  
  const [currentChord, setCurrentChord] = useState<string>('--');
  const [nextChord, setNextChord] = useState<string>('');
  
  const requestRef = useRef<number | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const lineRefs = useRef<(HTMLDivElement | null)[]>([]);

  const lines = useMemo(() => song.content.split('\n'), [song.content]);

  useEffect(() => {
    const lib = getLibrary();
    const exists = lib.some(s => s.title === song.title && s.artist === song.artist && s.difficulty === song.difficulty);
    setIsSaved(exists);
  }, [song]);

  useEffect(() => {
    if (isFocusMode) {
      setScrollSettings(prev => ({ ...prev, isPlaying: true }));
      setFontSize(prev => Math.max(prev, 20));
    } else {
      setScrollSettings(prev => ({ ...prev, isPlaying: false }));
    }
  }, [isFocusMode]);

  const updateActiveChord = () => {
    if (!containerRef.current) return;
    const container = containerRef.current;
    const containerRect = container.getBoundingClientRect();
    const readingZoneY = containerRect.top + (containerRect.height * 0.25);

    let activeLineIndex = -1;
    for (let i = 0; i < lineRefs.current.length; i++) {
      const el = lineRefs.current[i];
      if (el) {
        const rect = el.getBoundingClientRect();
        if (rect.top <= readingZoneY && rect.bottom >= readingZoneY - 50) {
            activeLineIndex = i;
            break;
        }
      }
    }

    if (activeLineIndex !== -1) {
      const lineText = lines[activeLineIndex];
      const chordsInLine = lineText.match(CHORD_REGEX);
      if (chordsInLine && chordsInLine.length > 0) {
        setCurrentChord(chordsInLine[0]);
        if (chordsInLine.length > 1) {
             setNextChord(chordsInLine[1]);
        } else {
             let foundNext = '';
             for(let j = activeLineIndex + 1; j < Math.min(activeLineIndex + 5, lines.length); j++) {
                 const nextMatches = lines[j].match(CHORD_REGEX);
                 if (nextMatches && nextMatches.length > 0) {
                     foundNext = nextMatches[0];
                     break;
                 }
             }
             setNextChord(foundNext);
        }
      } 
    }
  };

  // --- Optimized Autoscroll Logic using requestAnimationFrame ---
  const animate = () => {
    if (containerRef.current && scrollSettings.isPlaying) {
      // Logic: Instead of changing the frequency, we change the PIXELS per frame.
      // This is much lighter for mobile processors.
      let pixelsPerFrame = 0.2; // Default for speed 3
      if (scrollSettings.speed === 5) pixelsPerFrame = 0.5;
      else if (scrollSettings.speed === 8) pixelsPerFrame = 1.2;
      else if (scrollSettings.speed === 12) pixelsPerFrame = 2.5; // Level 4 (Very Fast)

      containerRef.current.scrollTop += pixelsPerFrame;
      
      // Update chords roughly every 10 frames to save CPU
      if (Math.floor(Date.now() / 16) % 10 === 0) {
        updateActiveChord();
      }
      
      requestRef.current = requestAnimationFrame(animate);
    }
  };

  useEffect(() => {
    if (scrollSettings.isPlaying) {
      requestRef.current = requestAnimationFrame(animate);
    } else {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    }
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [scrollSettings.isPlaying, scrollSettings.speed]);

  const handleScroll = () => {
      if (!scrollSettings.isPlaying) {
          updateActiveChord();
      }
  };

  const toggleSave = () => {
    if (isSaved) {
      if (confirm('Remover esta cifra das suas salvas?')) {
        deleteSongFromLibrary(song.id);
        setIsSaved(false);
      }
    } else {
      saveSongToLibrary(song);
      setIsSaved(true);
      if (navigator.vibrate) navigator.vibrate(50);
    }
  };

  const handleGoogleSearch = () => {
    const query = encodeURIComponent(`${song.title} ${song.artist} letra`);
    window.open(`https://www.google.com/search?q=${query}`, '_blank');
  };

  const increaseFontSize = (e: React.MouseEvent) => {
    e.stopPropagation();
    setFontSize(prev => Math.min(prev + 2, 52));
  };

  const decreaseFontSize = (e: React.MouseEvent) => {
    e.stopPropagation();
    setFontSize(prev => Math.max(prev - 2, 12));
  };

  const strummingPattern = song.strummingPattern || "⬇️   ⬇️⬆️   ⬇️⬆️";
  const rhythmName = song.rhythmName || "Batida Universal";

  return (
    <div className={`flex flex-col h-full overflow-hidden relative font-sans transition-colors duration-500 ${isFocusMode ? 'bg-slate-900' : 'bg-slate-50'}`}>
      
      {!isFocusMode ? (
        <div className="absolute top-0 left-0 right-0 z-20 px-4 py-2 bg-white/90 backdrop-blur-md border-b border-indigo-100 shadow-sm flex items-center justify-between min-h-[90px]">
          <button 
            onClick={onBack} 
            className="flex flex-col items-center justify-center px-4 py-2 bg-indigo-50 hover:bg-indigo-100 rounded-xl border border-indigo-200 transition-all active:scale-95 shadow-sm mr-2 group min-w-[70px]"
          >
            <ChevronLeft className="w-8 h-8 text-indigo-600 group-hover:scale-110 transition-transform" />
            <span className="text-[10px] font-black uppercase tracking-wide text-indigo-700">Voltar</span>
          </button>
          
          <div className="text-center flex-1 mx-2 overflow-hidden flex flex-col items-center">
            <h2 className="text-lg font-bold text-slate-900 leading-tight line-clamp-1">{song.title}</h2>
            <div className="flex items-center justify-center gap-2 mt-0.5">
               <p className="text-sm text-slate-500 font-medium line-clamp-1">{song.artist}</p>
               <button onClick={handleGoogleSearch} className="text-indigo-400 hover:text-indigo-600">
                  <ExternalLink className="w-3 h-3" />
               </button>
            </div>

            <button 
              onClick={toggleSave} 
              className={`
                mt-1.5 flex items-center gap-1.5 px-3 py-1 rounded-lg text-[10px] uppercase font-bold tracking-wide transition-all border shadow-sm
                ${isSaved 
                  ? 'bg-emerald-50 text-emerald-600 border-emerald-200 hover:bg-emerald-100' 
                  : 'bg-white text-slate-500 border-slate-200 hover:text-indigo-600 hover:border-indigo-200'}
              `}
            >
              <Heart className={`w-3 h-3 ${isSaved ? 'fill-current' : ''}`} />
              {isSaved ? 'Salva' : 'Guardar Cifra'}
            </button>
          </div>

          <div className="flex gap-2 items-center">
            <button 
              onClick={onOpenChat} 
              className="p-3 text-indigo-500 hover:bg-indigo-50 rounded-full transition-colors border border-transparent hover:border-indigo-100"
            >
               <MessageCircle className="w-6 h-6" />
            </button>

            <button 
              onClick={() => setIsFocusMode(true)}
              className="sm:flex items-center gap-2 px-3 py-2 bg-indigo-600 text-white rounded-full font-bold text-xs shadow-lg hover:bg-indigo-700 transition-all"
            >
               <Maximize2 className="w-4 h-4" /> Só Tocar
            </button>
          </div>
        </div>
      ) : (
        <div className="absolute top-0 left-0 right-0 z-30 bg-slate-900 border-b border-slate-800 shadow-2xl">
           <div className="flex items-center justify-between p-4">
              <div className="flex flex-col">
                 <span className="text-[10px] uppercase text-slate-500 font-bold tracking-wider mb-1">Ritmo: {rhythmName}</span>
                 <span className="text-xl tracking-widest text-slate-300 font-bold">{strummingPattern}</span>
              </div>
              <button 
                onClick={() => setIsFocusMode(false)}
                className="flex items-center gap-2 px-4 py-2 bg-slate-800 text-red-400 rounded-full border border-slate-700 font-bold text-xs hover:bg-slate-700 transition-colors"
              >
                <Minimize2 className="w-4 h-4" /> Sair
              </button>
           </div>
           
           <div className="bg-slate-800/50 flex items-center justify-center py-4 border-t border-slate-700 relative overflow-hidden">
              <div className="flex items-center gap-8 relative z-10">
                 <div className="text-center opacity-50 scale-75 blur-[1px]">
                    <span className="text-xs text-slate-400 uppercase font-bold block mb-1">Anterior</span>
                    <span className="text-3xl font-bold text-slate-500">...</span>
                 </div>
                 <div className="text-center relative">
                    <div className="absolute -inset-4 bg-indigo-500/20 blur-xl rounded-full animate-pulse"></div>
                    <span className="text-xs text-indigo-400 uppercase font-bold block mb-1 tracking-widest">Tocar Agora</span>
                    <span className="text-6xl font-black text-white drop-shadow-[0_0_15px_rgba(99,102,241,0.5)] transition-all duration-300 transform scale-100">
                      {currentChord}
                    </span>
                 </div>
                 <div className="text-center opacity-70">
                    <span className="text-xs text-slate-400 uppercase font-bold block mb-1">Próximo</span>
                    <span className="text-4xl font-bold text-slate-400 flex items-center gap-1">
                      {nextChord || <span className="text-2xl opacity-50">--</span>}
                      {nextChord && <ArrowRight className="w-4 h-4 opacity-50" />}
                    </span>
                 </div>
              </div>
           </div>
        </div>
      )}

      <div 
        ref={containerRef}
        onScroll={handleScroll}
        className={`flex-1 overflow-y-auto px-6 scroll-smooth no-scrollbar ${isFocusMode ? 'pt-[220px] pb-32 bg-slate-900' : 'pt-28 pb-56 bg-slate-50'}`}
        onClick={() => setShowScrollControls(!showScrollControls)}
      >
        {!isFocusMode && (
          <div className="mb-8 mx-auto max-w-md">
              <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100 relative overflow-hidden group hover:shadow-md transition-shadow">
                <div className="absolute top-0 right-0 w-20 h-20 bg-indigo-50 rounded-bl-full opacity-50 -z-0"></div>
                <div className="relative z-10 flex flex-col items-center text-center">
                    <div className="flex items-center gap-2 mb-2">
                      <div className="p-1.5 bg-indigo-100 rounded-lg text-indigo-600">
                          <Music2 className="w-4 h-4" />
                      </div>
                      <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">
                          Ritmo: <span className="text-indigo-600">{rhythmName}</span>
                      </span>
                    </div>
                    <div className="bg-indigo-50/50 rounded-xl px-6 py-3 w-full border border-indigo-100/50">
                      <p className="text-3xl sm:text-4xl tracking-[0.2em] font-black text-slate-800 leading-none select-none">
                          {strummingPattern}
                      </p>
                    </div>
                    <div className="mt-4 pt-4 border-t border-slate-100 w-full flex justify-around items-center">
                        <div className="flex flex-col items-center">
                            <span className="text-[10px] text-slate-400 uppercase font-bold">Atual</span>
                            <span className="text-2xl font-black text-indigo-600">{currentChord}</span>
                        </div>
                        <ArrowRight className="w-4 h-4 text-slate-300" />
                        <div className="flex flex-col items-center">
                            <span className="text-[10px] text-slate-400 uppercase font-bold">Próximo</span>
                            <span className="text-xl font-bold text-slate-400">{nextChord || '--'}</span>
                        </div>
                    </div>
                </div>
              </div>
          </div>
        )}

        <div 
          className={`font-mono whitespace-pre-wrap leading-loose transition-all duration-200 select-none ${isFocusMode ? 'text-slate-300 text-center max-w-2xl mx-auto' : 'text-slate-800'}`}
          style={{ fontSize: `${fontSize}px` }}
        >
          {lines.map((line, index) => {
             const isChordLine = CHORD_REGEX.test(line);
             const isCurrentLineChord = currentChord !== '--' && line.includes(currentChord) && isChordLine;
             return (
               <div 
                 key={index} 
                 ref={el => { lineRefs.current[index] = el; }}
                 className={`
                    py-0.5 min-h-[1.5em] transition-colors duration-300 rounded-lg px-2
                    ${isFocusMode && isChordLine ? 'font-bold text-indigo-400' : ''}
                    ${isFocusMode && !isChordLine ? 'text-white' : ''}
                    ${!isFocusMode && isCurrentLineChord ? 'bg-indigo-50/50' : ''}
                 `}
               >
                 {line || '\u00A0'}
               </div>
             );
          })}
        </div>
      </div>

      <div className={`absolute bottom-6 left-0 right-0 px-6 flex justify-center z-30 pointer-events-none transition-opacity duration-300 ${!showScrollControls && isFocusMode ? 'opacity-0' : 'opacity-100'}`}>
        <div className="pointer-events-auto bg-slate-900/90 backdrop-blur-xl text-white rounded-3xl shadow-2xl shadow-indigo-900/20 p-5 flex flex-col gap-4 w-full max-w-sm border border-white/10">
          
          <div className="flex items-center justify-between gap-4">
             <button 
                onClick={(e) => {
                  e.stopPropagation();
                  setScrollSettings(prev => ({ ...prev, isPlaying: !prev.isPlaying }));
                }}
                className={`w-14 h-14 rounded-full flex items-center justify-center transition-all shadow-lg shrink-0 ${
                  scrollSettings.isPlaying 
                    ? 'bg-red-500 hover:bg-red-600 shadow-red-900/30' 
                    : 'bg-indigo-500 hover:bg-indigo-600 shadow-indigo-900/30'
                }`}
             >
                {scrollSettings.isPlaying ? <Pause className="w-6 h-6 fill-current" /> : <Play className="w-6 h-6 fill-current ml-1" />}
             </button>

             <div className="flex-1 min-w-0">
               <div className="flex justify-between items-center mb-2 px-1">
                 <span className="text-[10px] uppercase tracking-wider font-bold text-slate-400">Velocidade</span>
                 <span className={`text-xs font-mono font-bold ${scrollSettings.speed === 12 ? 'text-red-400' : 'text-indigo-300'}`}>
                    {scrollSettings.speed === 12 ? 'ULTRA' : `${scrollSettings.speed}x`}
                 </span>
               </div>
               
               <div className="flex justify-between items-center bg-white/10 rounded-xl p-1 gap-1">
                 {SCROLL_SPEEDS.map(s => (
                   <button
                    key={s}
                    onClick={(e) => {
                      e.stopPropagation();
                      setScrollSettings(prev => ({ ...prev, speed: s }));
                    }}
                    className={`flex-1 py-1.5 rounded-lg text-[10px] font-bold transition-all ${
                      scrollSettings.speed === s 
                        ? (s === 12 ? 'bg-red-500 text-white shadow-md' : 'bg-indigo-500 text-white shadow-md') 
                        : 'text-slate-400 hover:text-white hover:bg-white/5'
                    }`}
                   >
                     {s === 12 ? '4' : s === 8 ? '3' : s === 5 ? '2' : '1'}
                   </button>
                 ))}
               </div>
             </div>
          </div>

          <div className="w-full h-px bg-white/10"></div>

          <div className="flex items-center justify-between">
             <span className="text-[10px] uppercase tracking-wider font-bold text-slate-400 flex items-center gap-2">
               <Type className="w-4 h-4" /> Letra
             </span>
             <div className="flex items-center gap-3 bg-white/10 rounded-xl p-1.5">
                <button onClick={decreaseFontSize} className="p-1 hover:bg-white/10 rounded-lg text-slate-300 transition-colors">
                  <Minus className="w-5 h-5" />
                </button>
                <span className="text-sm font-bold font-mono w-8 text-center text-indigo-300 select-none">
                  {fontSize}
                </span>
                <button onClick={increaseFontSize} className="p-1 hover:bg-white/10 rounded-lg text-slate-300 transition-colors">
                  <Plus className="w-5 h-5" />
                </button>
             </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SongDisplay;
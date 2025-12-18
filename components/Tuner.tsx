import React, { useState, useEffect, useRef } from 'react';
import { ChevronLeft, Mic, MicOff, Settings2, Guitar, Music2, Gauge } from 'lucide-react';
import Button from './Button';

interface TunerProps {
  onBack: () => void;
}

type InstrumentType = 'nylon' | 'steel' | 'hybrid';
type TuningMode = 'chromatic' | 'standard' | 'dropD' | 'openG' | 'openD';

// Tuning Definitions
const TUNINGS = {
  chromatic: { name: "Cromático (Automático)", notes: [] },
  standard: {
    name: "Padrão (E A D G B E)",
    notes: [
      { name: "E", octave: 2, freq: 82.41 },
      { name: "A", octave: 2, freq: 110.00 },
      { name: "D", octave: 3, freq: 146.83 },
      { name: "G", octave: 3, freq: 196.00 },
      { name: "B", octave: 3, freq: 246.94 },
      { name: "E", octave: 4, freq: 329.63 },
    ]
  },
  dropD: {
    name: "Drop D (D A D G B E)",
    notes: [
      { name: "D", octave: 2, freq: 73.42 },
      { name: "A", octave: 2, freq: 110.00 },
      { name: "D", octave: 3, freq: 146.83 },
      { name: "G", octave: 3, freq: 196.00 },
      { name: "B", octave: 3, freq: 246.94 },
      { name: "E", octave: 4, freq: 329.63 },
    ]
  },
  openG: {
    name: "Open G (D G D G B D)",
    notes: [
      { name: "D", octave: 2, freq: 73.42 },
      { name: "G", octave: 2, freq: 98.00 },
      { name: "D", octave: 3, freq: 146.83 },
      { name: "G", octave: 3, freq: 196.00 },
      { name: "B", octave: 3, freq: 246.94 },
      { name: "D", octave: 4, freq: 293.66 },
    ]
  },
  openD: {
    name: "Open D (D A D F# A D)",
    notes: [
      { name: "D", octave: 2, freq: 73.42 },
      { name: "A", octave: 2, freq: 110.00 },
      { name: "D", octave: 3, freq: 146.83 },
      { name: "F#", octave: 3, freq: 185.00 },
      { name: "A", octave: 3, freq: 220.00 },
      { name: "D", octave: 4, freq: 293.66 },
    ]
  }
};

const NOTE_STRINGS = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];

const Tuner: React.FC<TunerProps> = ({ onBack }) => {
  // State
  const [isListening, setIsListening] = useState(false);
  const [instrument, setInstrument] = useState<InstrumentType>('nylon');
  const [tuningMode, setTuningMode] = useState<TuningMode>('standard');
  
  // Pitch Data
  const [pitchData, setPitchData] = useState({
    note: '--',
    octave: 0,
    cents: 0,
    frequency: 0,
    isStable: false
  });

  // Audio Refs
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const filterRef = useRef<BiquadFilterNode | null>(null);
  const rafIdRef = useRef<number | null>(null);
  const lastFrequenciesRef = useRef<number[]>([]); // Buffer for smoothing

  // --- DSP & Pitch Detection ---

  const autoCorrelate = (buf: Float32Array, sampleRate: number): number => {
    // Increased buffer size allows better bass detection
    const SIZE = buf.length;
    let rms = 0;

    for (let i = 0; i < SIZE; i++) {
      const val = buf[i];
      rms += val * val;
    }
    rms = Math.sqrt(rms / SIZE);

    // Dynamic Threshold based on instrument type
    // Nylon is quieter, Steel is louder but has more noise
    const threshold = instrument === 'nylon' ? 0.008 : 0.01; 
    if (rms < threshold) return -1; // Signal too weak

    let r1 = 0, r2 = SIZE - 1, thres = 0.2;
    for (let i = 0; i < SIZE / 2; i++) {
      if (Math.abs(buf[i]) < thres) { r1 = i; break; }
    }
    for (let i = 1; i < SIZE / 2; i++) {
      if (Math.abs(buf[SIZE - i]) < thres) { r2 = SIZE - i; break; }
    }

    buf = buf.slice(r1, r2);
    const newSize = buf.length;
    const c = new Array(newSize).fill(0);

    for (let i = 0; i < newSize; i++) {
      for (let j = 0; j < newSize - i; j++) {
        c[i] = c[i] + buf[j] * buf[j + i];
      }
    }

    let d = 0;
    while (c[d] > c[d + 1]) d++;
    let maxval = -1, maxpos = -1;
    for (let i = d; i < newSize; i++) {
      if (c[i] > maxval) {
        maxval = c[i];
        maxpos = i;
      }
    }
    let T0 = maxpos;

    // Parabolic Interpolation for High Precision
    const x1 = c[T0 - 1], x2 = c[T0], x3 = c[T0 + 1];
    const a = (x1 + x3 - 2 * x2) / 2;
    const b = (x3 - x1) / 2;
    if (a) T0 = T0 - b / (2 * a);

    return sampleRate / T0;
  };

  const updatePitch = () => {
    if (!analyserRef.current || !audioContextRef.current) return;

    const buffer = new Float32Array(4096); // High res buffer
    analyserRef.current.getFloatTimeDomainData(buffer);
    const frequency = autoCorrelate(buffer, audioContextRef.current.sampleRate);

    if (frequency !== -1 && frequency > 65 && frequency < 1200) {
      // Smoothing
      lastFrequenciesRef.current.push(frequency);
      if (lastFrequenciesRef.current.length > 5) lastFrequenciesRef.current.shift();
      
      const smoothedFreq = lastFrequenciesRef.current.reduce((a, b) => a + b, 0) / lastFrequenciesRef.current.length;

      // Calculate Note
      const noteNum = 12 * (Math.log(smoothedFreq / 440) / Math.log(2)) + 69;
      const roundedNote = Math.round(noteNum);
      const diff = roundedNote - noteNum; // Flat or Sharp?
      
      const noteName = NOTE_STRINGS[roundedNote % 12];
      const octave = Math.floor(roundedNote / 12) - 1;
      const cents = Math.floor(diff * 100);

      setPitchData({
        note: noteName,
        octave: octave,
        cents: cents,
        frequency: smoothedFreq,
        isStable: true
      });
    } else {
      // Decay stability visualization if no input
      setPitchData(prev => ({ ...prev, isStable: false }));
    }

    rafIdRef.current = requestAnimationFrame(updatePitch);
  };

  const startListening = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: { 
          echoCancellation: false,
          autoGainControl: false,
          noiseSuppression: false, // We want raw audio for music
          latency: 0
        } as any
      });

      audioContextRef.current = new window.AudioContext();
      const ctx = audioContextRef.current;

      // Audio Graph: Source -> Compressor -> Filter -> Analyser
      sourceRef.current = ctx.createMediaStreamSource(stream);
      
      // Compressor to sustain notes and normalize volume
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -50;
      compressor.knee.value = 40;
      compressor.ratio.value = 12;
      compressor.attack.value = 0;
      compressor.release.value = 0.25;

      // Low Pass Filter to remove upper harmonics (crucial for Steel strings)
      filterRef.current = ctx.createBiquadFilter();
      filterRef.current.type = 'lowpass';
      // Nylon needs lower cutoff to be smooth, Steel needs slightly higher but still filtered
      filterRef.current.frequency.value = instrument === 'nylon' ? 600 : 1000; 

      analyserRef.current = ctx.createAnalyser();
      analyserRef.current.fftSize = 4096; // High FFT size for bass precision

      sourceRef.current.connect(compressor);
      compressor.connect(filterRef.current);
      filterRef.current.connect(analyserRef.current);
      
      setIsListening(true);
      updatePitch();
    } catch (err) {
      alert("Erro ao acessar microfone. Permita o acesso para afinar.");
    }
  };

  const stopListening = () => {
    if (sourceRef.current) sourceRef.current.disconnect();
    if (analyserRef.current) analyserRef.current.disconnect();
    if (audioContextRef.current) audioContextRef.current.close();
    if (rafIdRef.current) cancelAnimationFrame(rafIdRef.current);
    
    setIsListening(false);
    setPitchData({ note: '--', octave: 0, cents: 0, frequency: 0, isStable: false });
  };

  // Update filter if instrument changes while listening
  useEffect(() => {
    if (filterRef.current && audioContextRef.current) {
      const cutoff = instrument === 'nylon' ? 600 : instrument === 'steel' ? 1000 : 800;
      filterRef.current.frequency.setValueAtTime(cutoff, audioContextRef.current.currentTime);
    }
  }, [instrument]);

  useEffect(() => {
    return () => stopListening();
  }, []);

  // --- Visual Logic ---
  const isPerfect = pitchData.isStable && Math.abs(pitchData.cents) <= 3;
  const isClose = pitchData.isStable && Math.abs(pitchData.cents) <= 10;
  
  // Find closest target string if in a specific mode
  const getTargetString = () => {
    if (tuningMode === 'chromatic') return null;
    
    let closest = null;
    let minDiff = Infinity;
    
    TUNINGS[tuningMode].notes.forEach((n, idx) => {
      // Check absolute diff in freq to find which string user is plucking
      const diff = Math.abs(pitchData.frequency - n.freq);
      if (diff < minDiff && diff < 20) { // Must be within 20hz to "lock on"
        minDiff = diff;
        closest = { ...n, index: idx + 1 };
      }
    });
    return closest;
  };

  const targetNote = getTargetString();
  const displayNote = targetNote ? targetNote.name : pitchData.note;
  const displayOctave = targetNote ? targetNote.octave : pitchData.octave;

  // Needle rotation (-45 to 45 deg)
  // We invert cents so sharp goes right, flat goes left
  const rotation = Math.max(-45, Math.min(45, pitchData.cents * -1)); 

  return (
    <div className="flex flex-col h-full bg-slate-900 text-white font-sans">
      {/* Header */}
      <div className="flex items-center justify-between p-4 bg-slate-800 shadow-lg z-10">
        <button onClick={onBack} className="p-2 text-slate-400 hover:text-white rounded-full">
          <ChevronLeft className="w-6 h-6" />
        </button>
        <div className="flex flex-col items-center">
           <h2 className="text-lg font-bold tracking-wide">AFINADOR PRO</h2>
           <span className="text-[10px] text-green-400 uppercase tracking-widest font-bold">Alta Precisão</span>
        </div>
        <div className="w-10"></div> {/* Spacer */}
      </div>

      <div className="flex-1 overflow-y-auto pb-6">
        
        {/* Instrument Selector */}
        <div className="p-6 pb-2">
           <p className="text-xs text-slate-500 text-center mb-3 uppercase tracking-wider font-bold">Selecione seu Violão</p>
           <div className="flex bg-slate-800 p-1 rounded-xl">
             <button 
               onClick={() => setInstrument('nylon')}
               className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${instrument === 'nylon' ? 'bg-orange-600 text-white shadow-lg' : 'text-slate-400 hover:text-white'}`}
             >
               NYLON
             </button>
             <button 
               onClick={() => setInstrument('hybrid')}
               className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${instrument === 'hybrid' ? 'bg-teal-600 text-white shadow-lg' : 'text-slate-400 hover:text-white'}`}
             >
               MISTO
             </button>
             <button 
               onClick={() => setInstrument('steel')}
               className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${instrument === 'steel' ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-400 hover:text-white'}`}
             >
               AÇO
             </button>
           </div>
        </div>

        {/* Tuning Mode Selector */}
        <div className="px-6 pb-6">
           <div className="flex items-center justify-between mb-2">
             <label className="text-xs text-slate-500 uppercase tracking-wider font-bold">Modo de Afinação</label>
           </div>
           <select 
             value={tuningMode}
             onChange={(e) => setTuningMode(e.target.value as TuningMode)}
             className="w-full bg-slate-800 text-white text-sm font-medium rounded-xl border border-slate-700 p-3 outline-none focus:border-indigo-500"
           >
             {Object.entries(TUNINGS).map(([key, val]) => (
               <option key={key} value={key}>{val.name}</option>
             ))}
           </select>
        </div>

        {/* Main Display Area */}
        <div className="flex flex-col items-center justify-center py-4 relative">
          
          {/* Target String Indicators (Only in non-chromatic) */}
          {tuningMode !== 'chromatic' && (
             <div className="flex justify-between w-full max-w-xs px-4 mb-4">
                {TUNINGS[tuningMode].notes.map((n, idx) => (
                  <div key={idx} className={`
                    flex flex-col items-center transition-all duration-300
                    ${targetNote && targetNote.index === idx + 1 ? 'scale-125 -translate-y-1' : 'opacity-40'}
                  `}>
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border-2 mb-1
                       ${targetNote && targetNote.index === idx + 1 
                         ? (isPerfect ? 'bg-green-500 border-green-500 text-slate-900' : 'bg-transparent border-indigo-400 text-indigo-400') 
                         : 'border-slate-600 text-slate-500'}
                    `}>
                      {n.name}
                    </div>
                    <span className="text-[9px] text-slate-500">{idx+1}</span>
                  </div>
                ))}
             </div>
          )}

          {/* Needle Gauge */}
          <div className="relative w-72 h-36">
            {/* Background Arc */}
            <div className="absolute bottom-0 w-full h-full border-[20px] border-slate-800 rounded-t-full border-b-0"></div>
            
            {/* Tick Marks */}
            <div className="absolute bottom-0 left-1/2 -translate-x-1/2 mb-1 w-0.5 h-4 bg-slate-600"></div> {/* 0 */}
            <div className="absolute bottom-0 left-1/2 -translate-x-1/2 mb-1 w-0.5 h-3 bg-slate-700 rotate-12 origin-bottom transform translate-y-[-10px]"></div>
            <div className="absolute bottom-0 left-1/2 -translate-x-1/2 mb-1 w-0.5 h-3 bg-slate-700 -rotate-12 origin-bottom transform translate-y-[-10px]"></div>

            {/* Needle */}
            <div 
              className={`absolute bottom-0 left-1/2 w-1.5 h-32 origin-bottom rounded-full transition-transform duration-100 ease-out z-10
                ${!isListening ? 'bg-slate-700' : isPerfect ? 'bg-green-400 shadow-[0_0_15px_#4ade80]' : 'bg-red-500'}
              `}
              style={{ transform: `translateX(-50%) rotate(${rotation}deg)` }}
            >
               <div className="w-3 h-3 bg-white rounded-full absolute top-0 left-1/2 -translate-x-1/2"></div>
            </div>

            {/* Labels */}
            <div className="absolute bottom-2 left-4 text-xs font-bold text-red-500">♭</div>
            <div className="absolute bottom-2 right-4 text-xs font-bold text-red-500">♯</div>
            <div className={`absolute bottom-8 left-1/2 -translate-x-1/2 text-xs font-bold px-2 py-0.5 rounded-full transition-opacity duration-300
              ${isPerfect ? 'bg-green-900/80 text-green-400 opacity-100' : 'opacity-0'}
            `}>
              PERFEITO
            </div>
          </div>

          {/* Note Name Big */}
          <div className="mt-2 text-center">
             <div className="flex items-baseline justify-center">
               <span className={`text-8xl font-black tracking-tighter transition-colors duration-200
                  ${!isListening ? 'text-slate-700' : isPerfect ? 'text-green-400' : isClose ? 'text-white' : 'text-slate-300'}
               `}>
                 {displayNote === '--' ? '--' : displayNote}
               </span>
               <span className="text-2xl font-medium text-slate-500 ml-1">
                 {displayNote !== '--' && displayOctave}
               </span>
             </div>
             
             {/* Hz Display */}
             <div className="h-8 flex items-center justify-center gap-2 mt-2">
               {isListening && pitchData.frequency > 0 && (
                 <div className="bg-slate-800 px-3 py-1 rounded-md border border-slate-700 text-slate-400 font-mono text-sm">
                    {pitchData.frequency.toFixed(1)} <span className="text-xs text-slate-600">Hz</span>
                 </div>
               )}
             </div>

             {/* Cent Deviation Bar */}
             {isListening && pitchData.isStable && (
               <div className="w-48 h-1.5 bg-slate-800 rounded-full mt-4 overflow-hidden relative">
                 <div className="absolute left-1/2 top-0 bottom-0 w-0.5 bg-slate-600 z-10"></div>
                 <div 
                   className={`h-full transition-all duration-200 ${isPerfect ? 'bg-green-500' : 'bg-red-500'}`}
                   style={{
                     width: `${Math.min(50, Math.abs(pitchData.cents))}%`,
                     marginLeft: pitchData.cents < 0 ? `${50 - Math.min(50, Math.abs(pitchData.cents))}%` : '50%',
                   }}
                 ></div>
               </div>
             )}
          </div>

        </div>
        
        {/* Controls */}
        <div className="px-6 mt-4">
          {!isListening ? (
            <Button 
              onClick={startListening} 
              fullWidth 
              className="bg-green-600 hover:bg-green-500 text-white shadow-lg shadow-green-900/50 border-0 h-14 text-lg"
            >
              <Mic className="w-6 h-6 mr-2" /> Tocar para Afinar
            </Button>
          ) : (
            <Button 
              onClick={stopListening} 
              fullWidth 
              variant="danger"
              className="h-14 text-lg bg-slate-800 border-slate-700 hover:bg-red-900/30 text-red-400"
            >
              <MicOff className="w-6 h-6 mr-2" /> Parar
            </Button>
          )}
          
          <p className="text-center text-[10px] text-slate-600 mt-4 max-w-xs mx-auto">
            Dica: Toque a corda suavemente e deixe o som soar. Para violões de aço novos, selecione "AÇO" para filtrar o brilho excessivo.
          </p>
        </div>

      </div>
    </div>
  );
};

export default Tuner;
import React, { useState, useEffect } from 'react';
import { COMMON_CHORDS } from '../constants';
import Button from './Button';
import { Check, ChevronLeft } from 'lucide-react';
import { getSettings, saveSettings } from '../services/storageService';

interface ChordSelectorProps {
  onBack: () => void;
}

const ChordSelector: React.FC<ChordSelectorProps> = ({ onBack }) => {
  const [selectedChords, setSelectedChords] = useState<string[]>([]);

  useEffect(() => {
    const settings = getSettings();
    setSelectedChords(settings.knownChords);
  }, []);

  const toggleChord = (chord: string) => {
    setSelectedChords(prev => 
      prev.includes(chord) 
        ? prev.filter(c => c !== chord)
        : [...prev, chord]
    );
  };

  const handleSave = () => {
    saveSettings({ knownChords: selectedChords });
    onBack();
  };

  return (
    <div className="flex flex-col h-full bg-slate-50">
      <div className="flex items-center p-4 bg-white/80 backdrop-blur-md sticky top-0 z-10 border-b border-slate-100">
        <button onClick={onBack} className="p-2 text-slate-600 hover:bg-slate-100 rounded-full mr-2">
          <ChevronLeft className="w-6 h-6" />
        </button>
        <h2 className="text-xl font-bold text-slate-800">Meus Acordes</h2>
      </div>

      <div className="flex-1 overflow-y-auto p-6 pb-24">
        <div className="bg-indigo-50 p-4 rounded-2xl mb-6 border border-indigo-100">
           <p className="text-indigo-800 font-medium text-center text-sm">
             Toque nos acordes que você já sabe. Vamos adaptar as músicas para usar apenas eles!
           </p>
        </div>

        <div className="grid grid-cols-4 gap-3 sm:grid-cols-5 md:grid-cols-6">
          {COMMON_CHORDS.map(chord => {
             const isSelected = selectedChords.includes(chord);
             return (
              <button
                key={chord}
                onClick={() => toggleChord(chord)}
                className={`
                  aspect-square flex items-center justify-center rounded-2xl text-lg font-bold border-2 transition-all duration-200
                  ${isSelected
                    ? 'bg-indigo-600 border-indigo-600 text-white shadow-lg shadow-indigo-200 scale-105'
                    : 'bg-white border-slate-200 text-slate-400 hover:border-indigo-300 hover:text-indigo-500'
                  }
                `}
              >
                {chord}
              </button>
             );
          })}
        </div>
      </div>

      <div className="p-4 bg-white border-t border-slate-100 sticky bottom-0">
         <Button onClick={handleSave} fullWidth>
           <Check className="w-5 h-5" /> Salvar Preferências
         </Button>
      </div>
    </div>
  );
};

export default ChordSelector;
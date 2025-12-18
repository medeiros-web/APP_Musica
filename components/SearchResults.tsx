import React, { useState } from 'react';
import { SearchResult } from '../types';
import { ChevronLeft, Music, ArrowRight, Loader2 } from 'lucide-react';

interface SearchResultsProps {
  results: SearchResult[];
  onSelect: (result: SearchResult) => void;
  onBack: () => void;
  isLoading?: boolean;
}

const SearchResults: React.FC<SearchResultsProps> = ({ results, onSelect, onBack, isLoading = false }) => {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  const handleItemClick = (item: SearchResult, index: number) => {
    if (isLoading) return;
    setSelectedIndex(index);
    onSelect(item);
  };

  return (
    <div className="flex flex-col h-full bg-slate-50">
      <div className="flex items-center p-4 bg-white/80 backdrop-blur-md sticky top-0 z-10 border-b border-slate-100">
        <button 
          onClick={onBack} 
          disabled={isLoading}
          className="p-2 text-slate-600 hover:bg-slate-100 rounded-full mr-2 disabled:opacity-50"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>
        <div>
          <h2 className="text-xl font-bold text-slate-800">Resultados</h2>
          <p className="text-xs text-slate-500">Selecione a versão correta</p>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        <div className="space-y-3">
          {results.map((item, index) => {
            const isSelected = selectedIndex === index;
            
            return (
              <button
                key={index}
                onClick={() => handleItemClick(item, index)}
                disabled={isLoading}
                className={`
                  w-full text-left p-5 rounded-2xl shadow-sm border flex items-center justify-between transition-all group
                  ${isSelected 
                    ? 'bg-indigo-50 border-indigo-500 shadow-indigo-100 ring-1 ring-indigo-500 scale-[0.98]' 
                    : 'bg-white border-slate-100 hover:border-indigo-200 active:scale-[0.98] hover:shadow-md'
                  }
                  ${isLoading && !isSelected ? 'opacity-40' : ''}
                `}
              >
                <div className="flex items-center gap-4">
                  <div className={`
                    w-12 h-12 rounded-xl flex items-center justify-center shrink-0 transition-colors
                    ${isSelected ? 'bg-indigo-500 text-white' : 'bg-slate-100 text-slate-400 group-hover:bg-indigo-50 group-hover:text-indigo-500'}
                  `}>
                    {isSelected && isLoading ? (
                      <Loader2 className="w-6 h-6 animate-spin" />
                    ) : (
                      <Music className="w-6 h-6" />
                    )}
                  </div>
                  <div>
                    <h3 className={`
                      font-bold text-lg line-clamp-1 transition-colors
                      ${isSelected ? 'text-indigo-900' : 'text-slate-800'}
                    `}>
                      {item.title}
                    </h3>
                    <p className={`
                      text-sm font-medium line-clamp-1
                      ${isSelected ? 'text-indigo-600' : 'text-slate-500'}
                    `}>
                      {item.artist}
                    </p>
                    {item.snippet && (
                         <p className="text-xs text-slate-400 mt-1 line-clamp-1">{item.snippet}</p>
                    )}
                  </div>
                </div>
                
                {isSelected && isLoading ? (
                   <span className="text-xs font-bold text-indigo-500 animate-pulse bg-indigo-100 px-2 py-1 rounded-md">Gerando...</span>
                ) : (
                   <ArrowRight className={`
                     w-5 h-5 transition-colors
                     ${isSelected ? 'text-indigo-500' : 'text-slate-300 group-hover:text-indigo-400'}
                   `} />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default SearchResults;
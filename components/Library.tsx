import React, { useState, useEffect } from 'react';
import { Song } from '../types';
import { getLibrary, deleteSongFromLibrary, getHistory, saveSongToLibrary, exportData, importData } from '../services/storageService';
import { ChevronLeft, Music, Trash2, Calendar, Clock, Heart, Download, Upload, FileJson, AlertCircle } from 'lucide-react';

interface LibraryProps {
  onSelectSong: (song: Song) => void;
  onBack: () => void;
}

type Tab = 'favorites' | 'history';

const Library: React.FC<LibraryProps> = ({ onSelectSong, onBack }) => {
  const [activeTab, setActiveTab] = useState<Tab>('favorites');
  const [songs, setSongs] = useState<Song[]>([]);
  const [history, setHistory] = useState<Song[]>([]);
  const [showBackupMenu, setShowBackupMenu] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = () => {
    setSongs(getLibrary());
    setHistory(getHistory());
  };

  const handleDelete = (e: React.MouseEvent | React.TouchEvent, id: string) => {
    e.stopPropagation();
    e.preventDefault();
    if (e.nativeEvent) {
        e.nativeEvent.stopImmediatePropagation();
    }
    
    // Only delete from favorites
    deleteSongFromLibrary(id);
    setSongs(prev => prev.filter(s => s.id !== id));
  };

  const handlePromoteToFavorite = (e: React.MouseEvent, song: Song) => {
    e.stopPropagation();
    saveSongToLibrary(song);
    // Refresh lists
    loadData();
    // Visual feedback could be added here
    if (navigator.vibrate) navigator.vibrate(50);
  };

  const handleBackup = () => {
    const dataStr = exportData();
    const blob = new Blob([dataStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `violao_toca_facil_backup_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleRestore = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (importData(content)) {
        alert("Backup restaurado com sucesso!");
        loadData();
        setShowBackupMenu(false);
      } else {
        alert("Erro ao restaurar arquivo. Verifique se é um backup válido.");
      }
    };
    reader.readAsText(file);
  };

  const displayList = activeTab === 'favorites' ? songs : history;

  return (
    <div className="flex flex-col h-full bg-slate-50">
      {/* Header */}
      <div className="bg-white/80 backdrop-blur-md sticky top-0 z-10 border-b border-slate-100">
        <div className="flex items-center justify-between p-4">
            <div className="flex items-center">
                <button onClick={onBack} className="p-2 text-slate-600 hover:bg-slate-100 rounded-full mr-2">
                <ChevronLeft className="w-6 h-6" />
                </button>
                <h2 className="text-xl font-bold text-slate-800">Biblioteca</h2>
            </div>
            
            <button 
                onClick={() => setShowBackupMenu(!showBackupMenu)}
                className="p-2 text-indigo-600 bg-indigo-50 hover:bg-indigo-100 rounded-full transition-colors"
                title="Backup e Restauração"
            >
                <Download className="w-5 h-5" />
            </button>
        </div>

        {/* Backup Menu (Collapsible) */}
        {showBackupMenu && (
            <div className="bg-indigo-50 p-4 border-b border-indigo-100 animate-in slide-in-from-top-2">
                <h3 className="text-sm font-bold text-indigo-900 mb-2 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4" /> Segurança dos Dados
                </h3>
                <p className="text-xs text-indigo-700 mb-3 leading-relaxed">
                    Suas cifras ficam salvas neste dispositivo. Para garantir que você não perca nada, faça download do backup regularmente.
                </p>
                <div className="flex gap-3">
                    <button 
                        onClick={handleBackup}
                        className="flex-1 flex items-center justify-center gap-2 bg-indigo-600 text-white py-2 rounded-xl text-xs font-bold hover:bg-indigo-700 transition-colors shadow-sm"
                    >
                        <FileJson className="w-4 h-4" /> Baixar Backup
                    </button>
                    <label className="flex-1 flex items-center justify-center gap-2 bg-white text-indigo-600 border border-indigo-200 py-2 rounded-xl text-xs font-bold hover:bg-indigo-50 transition-colors shadow-sm cursor-pointer">
                        <Upload className="w-4 h-4" /> Restaurar
                        <input type="file" accept=".json" onChange={handleRestore} className="hidden" />
                    </label>
                </div>
            </div>
        )}

        {/* Tabs */}
        <div className="flex px-4 pb-0 pt-2 gap-6">
            <button 
                onClick={() => setActiveTab('favorites')}
                className={`flex-1 pb-3 text-sm font-bold border-b-2 transition-all flex items-center justify-center gap-2 ${
                    activeTab === 'favorites' 
                    ? 'border-indigo-600 text-indigo-600' 
                    : 'border-transparent text-slate-400 hover:text-slate-600'
                }`}
            >
                <Heart className={`w-4 h-4 ${activeTab === 'favorites' ? 'fill-current' : ''}`} />
                Favoritas
                <span className="bg-slate-100 text-slate-500 text-[10px] px-2 py-0.5 rounded-full ml-1">{songs.length}</span>
            </button>
            <button 
                onClick={() => setActiveTab('history')}
                className={`flex-1 pb-3 text-sm font-bold border-b-2 transition-all flex items-center justify-center gap-2 ${
                    activeTab === 'history' 
                    ? 'border-indigo-600 text-indigo-600' 
                    : 'border-transparent text-slate-400 hover:text-slate-600'
                }`}
            >
                <Clock className="w-4 h-4" />
                Histórico
                <span className="bg-slate-100 text-slate-500 text-[10px] px-2 py-0.5 rounded-full ml-1">{history.length}</span>
            </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        {displayList.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-slate-400 mt-[-50px]">
            <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center mb-4">
               {activeTab === 'favorites' ? <Heart className="w-8 h-8 opacity-30" /> : <Clock className="w-8 h-8 opacity-30" />}
            </div>
            <p className="text-center font-medium">
                {activeTab === 'favorites' ? 'Nenhuma cifra favorita.' : 'Histórico vazio.'}
            </p>
            <p className="text-sm opacity-60 mt-1 max-w-[200px] text-center leading-relaxed">
                {activeTab === 'favorites' 
                  ? 'Clique no coração ao visualizar uma música para salvar aqui.' 
                  : 'As músicas que você criar ou visualizar aparecerão aqui automaticamente.'}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {displayList.map(song => {
                const isFav = songs.some(s => s.id === song.id); // Check if history item is also fav
                
                return (
                <div 
                    key={song.id}
                    onClick={() => onSelectSong(song)}
                    className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex items-center justify-between active:scale-[0.99] transition-all hover:shadow-md cursor-pointer group relative overflow-hidden"
                >
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                        <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${activeTab === 'favorites' ? 'bg-indigo-50 text-indigo-500' : 'bg-slate-100 text-slate-500'}`}>
                            <Music className="w-6 h-6" />
                        </div>
                        <div className="overflow-hidden pr-2">
                            <h3 className="font-bold text-slate-800 text-lg leading-tight truncate">{song.title}</h3>
                            <p className="text-sm text-slate-500 font-medium truncate">{song.artist}</p>
                            
                            <div className="flex items-center gap-2 mt-1">
                                <span className={`
                                text-[10px] uppercase font-bold px-2 py-0.5 rounded-full truncate
                                ${song.difficulty === 'simplified' ? 'bg-green-100 text-green-700' : 
                                    song.difficulty === 'adapted' ? 'bg-violet-100 text-violet-700' : 
                                    'bg-orange-100 text-orange-700'}
                                `}>
                                {song.difficulty === 'simplified' ? 'Facilitada' : 
                                    song.difficulty === 'adapted' ? 'Adaptada' : 'Original'}
                                </span>
                                {song.createdAt && (
                                <span className="hidden sm:flex items-center text-[10px] text-slate-400">
                                    <Calendar className="w-3 h-3 mr-1" />
                                    {new Date(song.createdAt).toLocaleDateString()}
                                </span>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Actions */}
                    <div 
                        className="pl-2 relative z-30 flex items-center h-full gap-2"
                        onClick={(e) => { e.stopPropagation(); }}
                    >
                        {activeTab === 'favorites' ? (
                            <button 
                                type="button"
                                onClick={(e) => handleDelete(e, song.id)}
                                className="p-3 bg-red-50 text-red-500 border border-red-100 rounded-xl hover:bg-red-500 hover:text-white transition-all shadow-sm active:scale-90"
                                aria-label="Excluir"
                            >
                                <Trash2 className="w-5 h-5" />
                            </button>
                        ) : (
                            !isFav && (
                                <button 
                                    type="button"
                                    onClick={(e) => handlePromoteToFavorite(e, song)}
                                    className="p-3 bg-emerald-50 text-emerald-500 border border-emerald-100 rounded-xl hover:bg-emerald-500 hover:text-white transition-all shadow-sm active:scale-90"
                                    aria-label="Favoritar"
                                >
                                    <Heart className="w-5 h-5" />
                                </button>
                            )
                        )}
                    </div>
                </div>
                );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default Library;
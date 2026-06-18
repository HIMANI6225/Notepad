import { useState, useEffect, useMemo, useRef } from 'react';
import axios from 'axios';
import { Search, Plus, X, Tag, Mic, Globe } from 'lucide-react';
import ReactQuill from 'react-quill-new';
import 'react-quill-new/dist/quill.snow.css';

const API_BASE_URL = 'http://localhost:3001/api';

const translations = {
  en: {
    searchPlaceholder: "Search notes by tag, title, or body...",
    newNote: "New Note",
    titlePlaceholder: "Title",
    bodyPlaceholder: "Note body...",
    tagsLabel: "Tags (Press Enter or Comma)",
    addTagsPlaceholder: "Add tags...",
    cancel: "Cancel",
    save: "Save Note",
    loading: "Loading notes...",
    noNotes: "No notes found.",
    adjustSearch: "Try adjusting your search.",
    titleRequired: "Title is required to create a note.",
    dictateStart: "Start dictating",
    dictateStop: "Stop dictating",
    unsupported: "Your browser does not support speech recognition.",
    langName: "English"
  },
  es: {
    searchPlaceholder: "Buscar notas por etiqueta, título o cuerpo...",
    newNote: "Nueva Nota",
    titlePlaceholder: "Título",
    bodyPlaceholder: "Cuerpo de la nota...",
    tagsLabel: "Etiquetas (Enter o Coma)",
    addTagsPlaceholder: "Añadir etiquetas...",
    cancel: "Cancelar",
    save: "Guardar",
    loading: "Cargando notas...",
    noNotes: "No se encontraron notas.",
    adjustSearch: "Intenta ajustar tu búsqueda.",
    titleRequired: "El título es obligatorio.",
    dictateStart: "Empezar a dictar",
    dictateStop: "Dejar de dictar",
    unsupported: "Tu navegador no soporta el reconocimiento de voz.",
    langName: "Español"
  },
  fr: {
    searchPlaceholder: "Rechercher par étiquette, titre ou corps...",
    newNote: "Nouvelle Note",
    titlePlaceholder: "Titre",
    bodyPlaceholder: "Corps de la note...",
    tagsLabel: "Étiquettes (Entrée ou Virgule)",
    addTagsPlaceholder: "Ajouter des étiquettes...",
    cancel: "Annuler",
    save: "Enregistrer",
    loading: "Chargement...",
    noNotes: "Aucune note trouvée.",
    adjustSearch: "Essayez de modifier votre recherche.",
    titleRequired: "Le titre est requis.",
    dictateStart: "Commencer la dictée",
    dictateStop: "Arrêter la dictée",
    unsupported: "Votre navigateur ne supporte pas la reconnaissance vocale.",
    langName: "Français"
  },
  hi: {
    searchPlaceholder: "टैग, शीर्षक या विवरण द्वारा खोजें...",
    newNote: "नया नोट",
    titlePlaceholder: "शीर्षक",
    bodyPlaceholder: "नोट का विवरण...",
    tagsLabel: "टैग (एंटर या कॉमा दबाएं)",
    addTagsPlaceholder: "टैग जोड़ें...",
    cancel: "रद्द करें",
    save: "सेव करें",
    loading: "नोट्स लोड हो रहे हैं...",
    noNotes: "कोई नोट नहीं मिला।",
    adjustSearch: "अपनी खोज को बदलने का प्रयास करें।",
    titleRequired: "नोट बनाने के लिए शीर्षक आवश्यक है।",
    dictateStart: "बोलना शुरू करें",
    dictateStop: "बोलना बंद करें",
    unsupported: "आपका ब्राउज़र स्पीच रिकग्निशन का समर्थन नहीं करता है।",
    langName: "हिंदी"
  }
};

const langCodes = {
  en: 'en-US',
  es: 'es-ES',
  fr: 'fr-FR',
  hi: 'hi-IN'
};

const quillModules = {
  toolbar: [
    [{ 'font': [] }],
    [{ 'size': ['small', false, 'large', 'huge'] }],
    ['bold', 'italic', 'underline', 'strike'],
    [{ 'color': [] }, { 'background': [] }],
    [{ 'script': 'sub'}, { 'script': 'super' }],
    [{ 'header': 1 }, { 'header': 2 }, 'blockquote', 'code-block'],
    [{ 'list': 'ordered'}, { 'list': 'bullet' }, { 'indent': '-1'}, { 'indent': '+1' }],
    [{ 'direction': 'rtl' }, { 'align': [] }],
    ['link', 'image', 'video'],
    ['clean']
  ],
};

function App() {
  const [lang, setLang] = useState('en');
  const t = translations[lang];

  const [notes, setNotes] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newNote, setNewNote] = useState({ title: '', body: '', tags: [] });
  const [tagInput, setTagInput] = useState('');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef(null);
  const quillRef = useRef(null);

  useEffect(() => {
    fetchNotes();
    
    // Initialize Web Speech API
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = false;
      
      recognition.onresult = (event) => {
        let finalTranscript = '';
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            finalTranscript += event.results[i][0].transcript + ' ';
          }
        }
        if (finalTranscript) {
          if (quillRef.current) {
            const editor = quillRef.current.getEditor();
            // Try to append safely to quill
            const range = editor.getSelection();
            const position = range ? range.index : editor.getLength();
            editor.insertText(position, finalTranscript);
            editor.setSelection(position + finalTranscript.length);
            // Trigger state update
            setNewNote(prev => ({ ...prev, body: editor.root.innerHTML }));
          } else {
            setNewNote(prev => ({ ...prev, body: prev.body + finalTranscript }));
          }
        }
      };

      recognition.onerror = (event) => {
        console.error("Speech recognition error", event.error);
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
    }
  }, []);

  // Update dictation language whenever selected UI language changes
  useEffect(() => {
    if (recognitionRef.current) {
      recognitionRef.current.lang = langCodes[lang];
    }
  }, [lang]);

  const toggleListening = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
    } else {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.start();
          setIsListening(true);
        } catch (e) {
          console.error(e);
        }
      } else {
        setError(t.unsupported);
      }
    }
  };

  const fetchNotes = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API_BASE_URL}/notes`);
      setNotes(response.data);
      setError(null);
    } catch (err) {
      setError('Failed to load notes. Ensure the server is running.');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateNote = async (e) => {
    e.preventDefault();
    if (!newNote.title.trim()) {
      setError(t.titleRequired);
      return;
    }
    
    // Ignore empty quill tags
    const cleanBody = newNote.body === '<p><br></p>' ? '' : newNote.body;
    const noteToSave = { ...newNote, body: cleanBody };

    try {
      const response = await axios.post(`${API_BASE_URL}/notes`, noteToSave);
      setNotes((prevNotes) => [response.data, ...prevNotes]);
      setIsModalOpen(false);
      setNewNote({ title: '', body: '', tags: [] });
      setTagInput('');
      setError(null);
    } catch (err) {
      setError('Failed to create note. Please try again.');
    }
  };

  const handleDeleteNote = async (id) => {
    try {
      await axios.delete(`${API_BASE_URL}/notes/${id}`);
      setNotes((prevNotes) => prevNotes.filter((note) => note.id !== id));
      setError(null);
    } catch (err) {
      setError('Failed to delete note. Please try again.');
    }
  };

  const handleTagInputKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      const tag = tagInput.trim().toLowerCase();
      if (tag && !newNote.tags.includes(tag)) {
        setNewNote((prev) => ({ ...prev, tags: [...prev.tags, tag] }));
      }
      setTagInput('');
    }
  };

  const removeTagFromNewNote = (tagToRemove) => {
    setNewNote((prev) => ({
      ...prev,
      tags: prev.tags.filter((tag) => tag !== tagToRemove),
    }));
  };

  // Helper to extract text from html for searching
  const stripHtml = (html) => {
    if (!html) return '';
    const tmp = document.createElement('DIV');
    tmp.innerHTML = html;
    return tmp.textContent || tmp.innerText || '';
  };

  const filteredNotes = useMemo(() => {
    if (!searchQuery.trim()) return notes;
    const query = searchQuery.toLowerCase();
    
    return notes.filter(note => {
      const titleMatch = note.title.toLowerCase().includes(query);
      const bodyMatch = note.body && stripHtml(note.body).toLowerCase().includes(query);
      const tagMatch = note.tags && note.tags.some(tag => tag.toLowerCase().includes(query));
      
      return titleMatch || bodyMatch || tagMatch;
    });
  }, [notes, searchQuery]);

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center">
      {/* Top App Bar / Search */}
      <header className="sticky top-0 z-10 w-full max-w-4xl px-4 py-3 bg-gray-50 flex gap-2 items-center">
        <div className="relative group flex-grow">
          <div className="absolute inset-y-0 left-0 flex items-center pl-4 pointer-events-none text-gray-500 group-focus-within:text-blue-600 transition-colors">
            <Search size={20} />
          </div>
          <input
            type="text"
            placeholder={t.searchPlaceholder}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-12 pr-10 py-3.5 bg-white border border-transparent rounded-full shadow-sm outline-none transition-all duration-300 focus:shadow-md focus:border-blue-200 focus:ring-4 focus:ring-blue-100 placeholder-gray-400 text-gray-800 text-base"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute inset-y-0 right-0 flex items-center pr-4 text-gray-400 hover:text-gray-600 transition-colors"
            >
              <X size={20} />
            </button>
          )}
        </div>

        {/* Language Selector */}
        <div className="relative flex items-center bg-white rounded-full px-3 py-3.5 shadow-sm border border-transparent hover:border-gray-200 transition-colors cursor-pointer group hidden sm:flex">
          <Globe size={20} className="text-gray-500 mr-2 group-hover:text-blue-600 transition-colors" />
          <select 
            value={lang} 
            onChange={(e) => setLang(e.target.value)}
            className="bg-transparent outline-none text-gray-700 font-medium cursor-pointer appearance-none pr-4"
          >
            {Object.keys(translations).map(k => (
              <option key={k} value={k}>{translations[k].langName}</option>
            ))}
          </select>
          <div className="absolute right-3 top-1/2 transform -translate-y-1/2 pointer-events-none">
            <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
          </div>
        </div>
      </header>

      {/* Main Content - Masonry Grid */}
      <main className="w-full max-w-4xl px-4 py-6 flex-grow">
        {error && (
          <div className="mb-6 p-4 bg-red-50 text-red-700 rounded-2xl border border-red-100 flex items-center shadow-sm">
            <span>{error}</span>
            <button onClick={() => setError(null)} className="ml-auto text-red-500 hover:text-red-700">
              <X size={20} />
            </button>
          </div>
        )}

        {loading ? (
          <div className="text-center py-20 text-gray-500">{t.loading}</div>
        ) : filteredNotes.length === 0 ? (
          <div className="text-center py-20 text-gray-500 flex flex-col items-center">
            <Tag size={48} className="mb-4 text-gray-300" />
            <p className="text-lg">{t.noNotes}</p>
            {searchQuery && <p className="text-sm mt-1">{t.adjustSearch}</p>}
          </div>
        ) : (
          <div className="masonry-grid">
            {filteredNotes.map((note) => (
              <div
                key={note.id}
                className="masonry-item bg-white rounded-[24px] p-5 elevation-1 hover:elevation-3 transition-shadow duration-300 border border-gray-100 group relative"
              >
                <button
                  onClick={() => handleDeleteNote(note.id)}
                  className="absolute top-4 right-4 text-gray-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity p-1 bg-gray-50 rounded-full hover:bg-red-50 z-10"
                  title="Delete Note"
                >
                  <X size={16} />
                </button>
                <h3 className="text-lg font-semibold text-gray-800 mb-2 pr-8 leading-tight">{note.title}</h3>
                {note.body && (
                  <div 
                    className="note-content text-gray-600 text-base mb-4 leading-relaxed"
                    dangerouslySetInnerHTML={{ __html: note.body }} 
                  />
                )}
                
                {note.tags && note.tags.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-4">
                    {note.tags.map((tag, index) => (
                      <span
                        key={index}
                        onClick={() => setSearchQuery(tag)}
                        className="inline-flex items-center px-3 py-1 rounded-lg bg-blue-50 text-blue-700 text-sm font-medium cursor-pointer hover:bg-blue-100 transition-colors border border-blue-100/50"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Floating Action Button */}
      <button
        onClick={() => setIsModalOpen(true)}
        className="fixed bottom-8 right-8 w-16 h-16 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl elevation-2 hover:elevation-3 flex items-center justify-center transition-all duration-300 active:scale-95 z-20"
        aria-label={t.newNote}
      >
        <Plus size={32} />
      </button>

      {/* Create Note Overlay Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/40 backdrop-blur-sm transition-opacity">
          <div className="bg-white w-full max-w-2xl rounded-[28px] overflow-hidden elevation-3 flex flex-col transform transition-all scale-100 max-h-[95vh] sm:max-h-[90vh]">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-white sticky top-0 z-10">
              <h2 className="text-xl font-semibold text-gray-800">{t.newNote}</h2>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-2 text-gray-500 hover:bg-gray-100 rounded-full transition-colors"
              >
                <X size={24} />
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto flex-grow flex flex-col min-h-0">
              <input
                type="text"
                placeholder={t.titlePlaceholder}
                value={newNote.title}
                onChange={(e) => setNewNote({ ...newNote, title: e.target.value })}
                className="w-full text-2xl font-semibold text-gray-800 outline-none placeholder-gray-400 mb-6 bg-transparent"
                autoFocus
              />
              
              <div className="relative mb-6 flex-grow flex flex-col">
                <ReactQuill 
                  ref={quillRef}
                  theme="snow" 
                  value={newNote.body} 
                  onChange={(content) => setNewNote({ ...newNote, body: content })} 
                  modules={quillModules}
                  placeholder={t.bodyPlaceholder}
                  className="flex-grow flex flex-col"
                />
                <button
                  onClick={toggleListening}
                  className={`absolute bottom-3 right-3 p-3 rounded-full transition-all duration-300 z-10 shadow-sm ${
                    isListening 
                      ? 'bg-red-100 text-red-600 animate-pulse elevation-1' 
                      : 'bg-white border border-gray-200 text-gray-500 hover:bg-gray-100 hover:text-gray-700'
                  }`}
                  title={isListening ? t.dictateStop : t.dictateStart}
                >
                  <Mic size={20} />
                </button>
              </div>
              
              <div className="mt-2">
                <div className="flex items-center text-sm font-medium text-gray-500 mb-2">
                  <Tag size={16} className="mr-1.5" /> {t.tagsLabel}
                </div>
                
                <div className="flex flex-wrap gap-2 items-center p-2 min-h-[48px] bg-gray-50 rounded-2xl border border-gray-100 focus-within:border-blue-200 focus-within:ring-2 focus-within:ring-blue-50 transition-all">
                  {newNote.tags.map((tag, index) => (
                    <span
                      key={index}
                      className="inline-flex items-center px-3 py-1 rounded-lg bg-white text-gray-700 text-sm font-medium border border-gray-200 shadow-sm"
                    >
                      {tag}
                      <button
                        onClick={() => removeTagFromNewNote(tag)}
                        className="ml-1.5 text-gray-400 hover:text-gray-600"
                      >
                        <X size={14} />
                      </button>
                    </span>
                  ))}
                  <input
                    type="text"
                    placeholder={newNote.tags.length === 0 ? t.addTagsPlaceholder : ""}
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyDown={handleTagInputKeyDown}
                    className="flex-grow outline-none bg-transparent min-w-[120px] text-sm text-gray-700 placeholder-gray-400 p-1"
                  />
                </div>
              </div>
            </div>

            <div className="px-6 py-4 bg-gray-50 flex justify-end sticky bottom-0 z-10 border-t border-gray-100 mt-auto">
              <button
                onClick={() => setIsModalOpen(false)}
                className="px-5 py-2.5 text-sm font-medium text-gray-600 hover:bg-gray-200 rounded-full transition-colors mr-2"
              >
                {t.cancel}
              </button>
              <button
                onClick={handleCreateNote}
                disabled={!newNote.title.trim()}
                className="px-6 py-2.5 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-full transition-colors disabled:opacity-50 disabled:cursor-not-allowed elevation-1 hover:elevation-2"
              >
                {t.save}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;

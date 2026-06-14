import React, { useState, useEffect, useCallback } from 'react';
import { Settings, BookOpen, BrainCircuit, Check, X, Loader2, ArrowRight, RotateCcw, Plus, Trash2, ChevronLeft } from 'lucide-react';

// --- НАСТРОЙКИ API ---
// Среда выполнения автоматически подставит ключ, если оставить его пустым.
const apiKey = ""; 

// Универсальная функция для вызова Gemini API с экспоненциальной задержкой (Backoff)
const generateContent = async (prompt, jsonSchema = null, customApiKey = "") => {
    const activeKey = customApiKey || apiKey;
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-09-2025:generateContent?key=${activeKey}`;
    
    const payload = {
        contents: [{ parts: [{ text: prompt }] }],
        systemInstruction: { parts: [{ text: "Ты — опытный преподаватель английского языка. Отвечай строго по формату." }] }
    };

    if (jsonSchema) {
        payload.generationConfig = {
            responseMimeType: "application/json",
            responseSchema: jsonSchema
        };
    }

    const delays = [1000, 2000, 4000, 8000, 16000];
    
    for (let i = 0; i <= delays.length; i++) {
        try {
            const response = await fetch(url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            
            if (!response.ok) throw new Error(`API Error: ${response.status}`);
            
            const result = await response.json();
            const text = result.candidates?.[0]?.content?.parts?.[0]?.text;
            
            if (!text) throw new Error("Пустой ответ от API");
            
            return jsonSchema ? JSON.parse(text) : text;
        } catch (err) {
            if (i === delays.length) throw err;
            await new Promise(r => setTimeout(r, delays[i]));
        }
    }
};

// --- КОМПОНЕНТЫ ПРИЛОЖЕНИЯ ---

export default function App() {
    const [stage, setStage] = useState('settings'); // 'settings', 'dictionary', 'exercises'
    const [settings, setSettings] = useState({
        level: 'A2',
        tenses: ['Present Simple'],
        userApiKey: ''
    });
    
    // Загружаем словарь из памяти или используем демо-слова
    const [dictionary, setDictionary] = useState(() => {
        const saved = localStorage.getItem('my_dictionary');
        if (saved) {
            try { return JSON.parse(saved); } catch (e) { console.error(e); }
        }
        return [
            { id: 1, en: 'maintain', ru: 'поддерживать' },
            { id: 2, en: 'develop', ru: 'развивать' },
            { id: 3, en: 'achieve', ru: 'достигать' },
            { id: 4, en: 'improve', ru: 'улучшать' }
        ];
    });
    
    // Храним ID слов, которые выбраны для текущей тренировки
    const [selectedWordIds, setSelectedWordIds] = useState(() => dictionary.map(w => w.id));
    const [currentExercise, setCurrentExercise] = useState(null);

    // Автоматически сохраняем весь словарь при его изменении
    useEffect(() => {
        localStorage.setItem('my_dictionary', JSON.stringify(dictionary));
    }, [dictionary]);

    // Отфильтрованные слова, которые пойдут в упражнения
    const wordsForSession = dictionary.filter(w => selectedWordIds.includes(w.id));

    // Этап 1: Настройки
    if (stage === 'settings') {
        return <SettingsStage settings={settings} setSettings={setSettings} onNext={() => setStage('dictionary')} />;
    }

    // Этап 2: Словарь
    if (stage === 'dictionary') {
        return (
            <DictionaryStage 
                dictionary={dictionary} 
                setDictionary={setDictionary} 
                selectedWordIds={selectedWordIds}
                setSelectedWordIds={setSelectedWordIds}
                onBack={() => setStage('settings')} 
                onNext={() => setStage('exercises')} 
            />
        );
    }

    // Этап 3: Упражнения (Меню и сами упражнения)
    if (stage === 'exercises') {
        if (currentExercise === null) {
            return <ExercisesMenu wordsCount={wordsForSession.length} onSelect={setCurrentExercise} onBack={() => setStage('dictionary')} />;
        }

        const ExerciseComponent = [null, Exercise1, Exercise2, Exercise3, Exercise4, Exercise5][currentExercise];
        return (
            <div className="min-h-screen bg-slate-50 p-4 md:p-8 font-sans text-slate-800">
                <div className="max-w-3xl mx-auto">
                    <button 
                        onClick={() => setCurrentExercise(null)}
                        className="flex items-center text-slate-500 hover:text-slate-800 mb-6 transition-colors"
                    >
                        <ChevronLeft className="w-5 h-5 mr-1" />
                        Назад к упражнениям
                    </button>
                    <ExerciseComponent words={wordsForSession} settings={settings} />
                </div>
            </div>
        );
    }

    return null;
}

// --- ЭТАП 1: НАСТРОЙКИ ---
// --- ЭТАП 1: НАСТРОЙКИ ---
function SettingsStage({ settings, setSettings, onNext }) {
    const levels = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
    const allTenses = ['Present Simple', 'Past Simple', 'Future Simple', 'Present Continuous', 'Past Continuous', 'Present Perfect'];

    const toggleTense = (tense) => {
        setSettings(prev => ({
            ...prev,
            tenses: prev.tenses.includes(tense) 
                ? prev.tenses.filter(t => t !== tense)
                : [...prev.tenses, tense]
        }));
    };

    return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-xl p-8 max-w-md w-full">
                <div className="flex items-center mb-6">
                    <Settings className="w-8 h-8 text-indigo-600 mr-3" />
                    <h1 className="text-2xl font-bold">Настройки профиля</h1>
                </div>

                <div className="space-y-6">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Ваш уровень английского:</label>
                        <select 
                            value={settings.level}
                            onChange={(e) => setSettings({...settings, level: e.target.value})}
                            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                        >
                            {levels.map(l => <option key={l} value={l}>{l}</option>)}
                        </select>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Знакомые времена:</label>
                        <div className="grid grid-cols-2 gap-2">
                            {allTenses.map(tense => (
                                <label key={tense} className="flex items-center space-x-2 p-2 bg-slate-50 rounded border cursor-pointer hover:bg-slate-100">
                                    <input 
                                        type="checkbox" 
                                        checked={settings.tenses.includes(tense)}
                                        onChange={() => toggleTense(tense)}
                                        className="rounded text-indigo-600 focus:ring-indigo-500"
                                    />
                                    <span className="text-sm">{tense}</span>
                                </label>
                            ))}
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">API Ключ (Опционально):</label>
                        <p className="text-xs text-gray-500 mb-2">Оставьте пустым, если запускаете в этой среде. Ключ подставится автоматически.</p>
                        <input 
                            type="password" 
                            placeholder="sk-..."
                            value={settings.userApiKey}
                            onChange={(e) => setSettings({...settings, userApiKey: e.target.value})}
                            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                        />
                    </div>

                    <button 
                        onClick={onNext}
                        disabled={settings.tenses.length === 0}
                        className="w-full bg-indigo-600 text-white font-medium py-3 rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-50 flex justify-center items-center"
                    >
                        Далее <ArrowRight className="w-5 h-5 ml-2" />
                    </button>
                </div>
            </div>
        </div>
    );
}

// --- ЭТАП 2: СЛОВАРЬ ---
function DictionaryStage({ dictionary, setDictionary, selectedWordIds, setSelectedWordIds, onBack, onNext }) {
    const [enInput, setEnInput] = useState('');
    const [ruInput, setRuInput] = useState('');

    const addWord = (e) => {
        e.preventDefault();
        if (!enInput.trim() || !ruInput.trim()) return;
        const newWord = { id: Date.now(), en: enInput.trim().toLowerCase(), ru: ruInput.trim().toLowerCase() };
        
        // Добавляем новое слово наверх списка
        setDictionary([newWord, ...dictionary]);
        // Автоматически ставим галочку на новом слове
        setSelectedWordIds([...selectedWordIds, newWord.id]); 
        
        setEnInput('');
        setRuInput('');
    };

    const deleteWord = (id) => {
        setDictionary(dictionary.filter(w => w.id !== id));
        setSelectedWordIds(selectedWordIds.filter(selectedId => selectedId !== id));
    };

    const toggleSelection = (id) => {
        if (selectedWordIds.includes(id)) {
            setSelectedWordIds(selectedWordIds.filter(selectedId => selectedId !== id));
        } else {
            setSelectedWordIds([...selectedWordIds, id]);
        }
    };

    const toggleAll = () => {
        if (selectedWordIds.length === dictionary.length) {
            setSelectedWordIds([]);
        } else {
            setSelectedWordIds(dictionary.map(w => w.id));
        }
    };

    return (
        <div className="min-h-screen bg-slate-50 p-4 md:p-8">
            <div className="max-w-2xl mx-auto bg-white rounded-2xl shadow-xl p-6 md:p-8">
                <button onClick={onBack} className="text-slate-500 hover:text-slate-800 mb-4 flex items-center">
                    <ChevronLeft className="w-4 h-4 mr-1"/> Назад
                </button>
                
                <div className="flex items-center justify-between mb-8">
                    <div className="flex items-center">
                        <BookOpen className="w-8 h-8 text-indigo-600 mr-3" />
                        <div>
                            <h1 className="text-2xl font-bold">Мой словарь</h1>
                            <p className="text-sm text-slate-500 mt-1">Все сохраненные слова</p>
                        </div>
                    </div>
                    <div className="text-right">
                        <div className="bg-indigo-100 text-indigo-800 text-sm font-medium px-3 py-1 rounded-full inline-block mb-1">
                            Выбрано: {selectedWordIds.length} / {dictionary.length}
                        </div>
                    </div>
                </div>

                <form onSubmit={addWord} className="flex gap-4 mb-6">
                    <input 
                        type="text" placeholder="Слово (напр. apple)" value={enInput} onChange={(e) => setEnInput(e.target.value)}
                        className="flex-1 p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                    />
                    <input 
                        type="text" placeholder="Перевод (напр. яблоко)" value={ruInput} onChange={(e) => setRuInput(e.target.value)}
                        className="flex-1 p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                    />
                    <button type="submit" className="bg-indigo-600 text-white p-3 rounded-lg hover:bg-indigo-700 transition">
                        <Plus className="w-6 h-6" />
                    </button>
                </form>

                <div className="flex justify-between items-center mb-4 px-2">
                    <label className="flex items-center text-sm text-slate-600 cursor-pointer hover:text-slate-900">
                        <input 
                            type="checkbox" 
                            checked={dictionary.length > 0 && selectedWordIds.length === dictionary.length}
                            onChange={toggleAll}
                            className="mr-2 rounded text-indigo-600 focus:ring-indigo-500 w-4 h-4"
                        />
                        Выбрать все
                    </label>
                    <span className="text-xs text-slate-400">Отметьте слова для тренировки</span>
                </div>

                <div className="space-y-3 mb-8 max-h-96 overflow-y-auto pr-2">
                    {dictionary.length === 0 ? (
                        <p className="text-center text-gray-500 py-8">Словарь пуст. Добавьте свои первые слова!</p>
                    ) : (
                        dictionary.map(word => {
                            const isSelected = selectedWordIds.includes(word.id);
                            return (
                                <div key={word.id} className={`flex justify-between items-center p-4 rounded-lg border transition-colors ${isSelected ? 'bg-indigo-50 border-indigo-200' : 'bg-slate-50 border-slate-200'}`}>
                                    <div className="flex gap-4 w-full items-center cursor-pointer" onClick={() => toggleSelection(word.id)}>
                                        <input 
                                            type="checkbox"
                                            checked={isSelected}
                                            onChange={() => {}} // Обрабатывается через onClick родителя
                                            className="rounded text-indigo-600 focus:ring-indigo-500 w-5 h-5 pointer-events-none"
                                        />
                                        <div className="flex-1 flex gap-4">
                                            <span className={`font-semibold text-lg flex-1 ${isSelected ? 'text-indigo-900' : 'text-slate-700'}`}>{word.en}</span>
                                            <span className={`flex-1 ${isSelected ? 'text-indigo-700' : 'text-slate-500'}`}>{word.ru}</span>
                                        </div>
                                    </div>
                                    <button onClick={() => deleteWord(word.id)} className="text-slate-400 hover:text-red-500 p-2 transition-colors ml-2">
                                        <Trash2 className="w-5 h-5" />
                                    </button>
                                </div>
                            );
                        })
                    )}
                </div>

                <button 
                    onClick={onNext}
                    disabled={selectedWordIds.length < 4}
                    className="w-full bg-emerald-600 text-white font-medium py-4 rounded-xl hover:bg-emerald-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex justify-center items-center text-lg shadow-lg hover:shadow-xl"
                >
                    Перейти к тренировкам
                    {selectedWordIds.length < 4 && <span className="ml-2 text-sm font-normal opacity-80">(Выберите мин. 4 слова)</span>}
                </button>
            </div>
        </div>
    );
}

// --- ЭТАП 3: МЕНЮ УПРАЖНЕНИЙ ---
function ExercisesMenu({ wordsCount, onSelect, onBack }) {
    const exercises = [
        { id: 1, title: "Флеш-карточки", desc: "Классический перевод слов туда-обратно", color: "bg-blue-500" },
        { id: 2, title: "Найди пару", desc: "Сопоставление английских слов и переводов", color: "bg-purple-500" },
        { id: 3, title: "Написание", desc: "Ввод слова на английском по русскому переводу", color: "bg-pink-500" },
        { id: 4, title: "Заполнение пропусков", desc: "Нейросеть генерирует контекст под ваш уровень", color: "bg-amber-500" },
        { id: 5, title: "Активный перевод", desc: "Перевод целого предложения на английский", color: "bg-emerald-500" },
    ];

    return (
        <div className="min-h-screen bg-slate-50 p-4 md:p-8">
            <div className="max-w-4xl mx-auto">
                <button onClick={onBack} className="text-slate-500 hover:text-slate-800 mb-6 flex items-center">
                    <ChevronLeft className="w-5 h-5 mr-1"/> Назад к словарю
                </button>

                <div className="flex items-center mb-8">
                    <BrainCircuit className="w-10 h-10 text-indigo-600 mr-4" />
                    <div>
                        <h1 className="text-3xl font-bold text-slate-800">Упражнения</h1>
                        <p className="text-slate-500 mt-1">Выберите режим для тренировки {wordsCount} слов</p>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {exercises.map(ex => (
                        <button 
                            key={ex.id}
                            onClick={() => onSelect(ex.id)}
                            className="bg-white p-6 rounded-2xl shadow-sm hover:shadow-xl transition-all border border-slate-100 flex flex-col text-left group hover:-translate-y-1"
                        >
                            <div className={`w-12 h-12 rounded-xl text-white flex items-center justify-center mb-4 ${ex.color}`}>
                                <span className="font-bold text-xl">{ex.id}</span>
                            </div>
                            <h3 className="text-xl font-bold mb-2 text-slate-800 group-hover:text-indigo-600 transition-colors">{ex.title}</h3>
                            <p className="text-slate-500 text-sm leading-relaxed">{ex.desc}</p>
                        </button>
                    ))}
                </div>
            </div>
        </div>
    );
}

// --- УПРАЖНЕНИЕ 1: Флеш-карточки ---
function Exercise1({ words }) {
    const [currentIndex, setCurrentIndex] = useState(0);
    const [isFlipped, setIsFlipped] = useState(false);
    const [direction, setDirection] = useState('en-ru'); // 'en-ru' or 'ru-en'
    const [queue, setQueue] = useState([]);

    useEffect(() => {
        // Перемешиваем слова
        setQueue([...words].sort(() => Math.random() - 0.5));
        setDirection(Math.random() > 0.5 ? 'en-ru' : 'ru-en');
    }, [words]);

    const handleNext = () => {
        if (currentIndex < queue.length - 1) {
            setCurrentIndex(prev => prev + 1);
            setIsFlipped(false);
            setDirection(Math.random() > 0.5 ? 'en-ru' : 'ru-en');
        } else {
            // Рестарт
            setQueue([...words].sort(() => Math.random() - 0.5));
            setCurrentIndex(0);
            setIsFlipped(false);
        }
    };

    if (queue.length === 0) return null;

    const currentWord = queue[currentIndex];
    const front = direction === 'en-ru' ? currentWord.en : currentWord.ru;
    const back = direction === 'en-ru' ? currentWord.ru : currentWord.en;

    return (
        <div className="bg-white rounded-3xl shadow-lg p-8 max-w-lg mx-auto text-center">
            <h2 className="text-2xl font-bold mb-6 text-slate-800">Флеш-карточки</h2>
            <p className="text-sm text-slate-500 mb-6">Слово {currentIndex + 1} из {queue.length}</p>
            
            <div 
                className="bg-indigo-50 border-2 border-indigo-100 rounded-2xl p-12 min-h-[250px] flex items-center justify-center cursor-pointer hover:bg-indigo-100 transition-colors mb-8"
                onClick={() => setIsFlipped(!isFlipped)}
            >
                <div className="text-3xl font-medium text-slate-800">
                    {isFlipped ? back : front}
                </div>
            </div>

            <div className="flex gap-4 justify-center">
                {!isFlipped ? (
                    <button onClick={() => setIsFlipped(true)} className="bg-indigo-600 text-white px-8 py-3 rounded-xl font-medium hover:bg-indigo-700 transition">
                        Показать ответ
                    </button>
                ) : (
                    <button onClick={handleNext} className="bg-emerald-600 text-white px-8 py-3 rounded-xl font-medium hover:bg-emerald-700 transition flex items-center">
                        Дальше <ArrowRight className="w-5 h-5 ml-2" />
                    </button>
                )}
            </div>
        </div>
    );
}

// --- УПРАЖНЕНИЕ 2: Найди пару ---
function Exercise2({ words }) {
    const [enList, setEnList] = useState([]);
    const [ruList, setRuList] = useState([]);
    const [selectedEn, setSelectedEn] = useState(null);
    const [selectedRu, setSelectedRu] = useState(null);
    const [matched, setMatched] = useState([]);
    const [error, setError] = useState(false);

    useEffect(() => {
        const en = [...words].sort(() => Math.random() - 0.5);
        const ru = [...words].sort(() => Math.random() - 0.5);
        setEnList(en);
        setRuList(ru);
    }, [words]);

    useEffect(() => {
        if (selectedEn && selectedRu) {
            if (selectedEn.id === selectedRu.id) {
                setMatched(prev => [...prev, selectedEn.id]);
                setSelectedEn(null);
                setSelectedRu(null);
            } else {
                setError(true);
                setTimeout(() => {
                    setError(false);
                    setSelectedEn(null);
                    setSelectedRu(null);
                }, 800);
            }
        }
    }, [selectedEn, selectedRu]);

    if (matched.length === words.length) {
        return (
            <div className="bg-white rounded-3xl shadow-lg p-12 text-center max-w-lg mx-auto">
                <div className="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-6">
                    <Check className="w-10 h-10" />
                </div>
                <h2 className="text-3xl font-bold mb-4 text-slate-800">Отлично!</h2>
                <p className="text-slate-600">Вы успешно нашли все пары.</p>
            </div>
        );
    }

    return (
        <div className="bg-white rounded-3xl shadow-lg p-6 md:p-8">
            <h2 className="text-2xl font-bold mb-6 text-slate-800 text-center">Найди пару</h2>
            <div className="grid grid-cols-2 gap-4 md:gap-12">
                {/* Английская колонка */}
                <div className="space-y-3">
                    {enList.map(word => {
                        const isMatched = matched.includes(word.id);
                        const isSelected = selectedEn?.id === word.id;
                        return (
                            <button
                                key={`en-${word.id}`}
                                disabled={isMatched}
                                onClick={() => setSelectedEn(word)}
                                className={`w-full p-4 rounded-xl text-left font-medium transition-all duration-300
                                    ${isMatched ? 'opacity-0 cursor-default' : ''}
                                    ${isSelected ? (error ? 'bg-red-500 text-white' : 'bg-indigo-600 text-white shadow-md') : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}
                                `}
                            >
                                {word.en}
                            </button>
                        );
                    })}
                </div>
                {/* Русская колонка */}
                <div className="space-y-3">
                    {ruList.map(word => {
                        const isMatched = matched.includes(word.id);
                        const isSelected = selectedRu?.id === word.id;
                        return (
                            <button
                                key={`ru-${word.id}`}
                                disabled={isMatched}
                                onClick={() => setSelectedRu(word)}
                                className={`w-full p-4 rounded-xl text-right font-medium transition-all duration-300
                                    ${isMatched ? 'opacity-0 cursor-default' : ''}
                                    ${isSelected ? (error ? 'bg-red-500 text-white' : 'bg-indigo-600 text-white shadow-md') : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}
                                `}
                            >
                                {word.ru}
                            </button>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}

// --- УПРАЖНЕНИЕ 3: Написание (Spelling) ---
function Exercise3({ words }) {
    const [queue, setQueue] = useState([]);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [input, setInput] = useState('');
    const [feedback, setFeedback] = useState(null); // 'correct' | 'wrong'

    useEffect(() => {
        setQueue([...words].sort(() => Math.random() - 0.5));
    }, [words]);

    if (queue.length === 0) return null;

    const currentWord = queue[currentIndex];

    const checkAnswer = (e) => {
        e.preventDefault();
        if (input.trim().toLowerCase() === currentWord.en) {
            setFeedback('correct');
            setTimeout(() => {
                setFeedback(null);
                setInput('');
                if (currentIndex < queue.length - 1) {
                    setCurrentIndex(prev => prev + 1);
                } else {
                    setQueue([...words].sort(() => Math.random() - 0.5));
                    setCurrentIndex(0);
                }
            }, 1000);
        } else {
            setFeedback('wrong');
            setTimeout(() => setFeedback(null), 1000);
        }
    };

    return (
        <div className="bg-white rounded-3xl shadow-lg p-8 max-w-lg mx-auto text-center">
            <h2 className="text-2xl font-bold mb-8 text-slate-800">Напиши на английском</h2>
            
            <div className="text-sm text-slate-500 uppercase tracking-widest font-semibold mb-2">Переведите слово:</div>
            <div className="text-4xl font-bold text-indigo-600 mb-10">
                {currentWord.ru}
            </div>

            <form onSubmit={checkAnswer} className="relative">
                <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="Введите английское слово..."
                    className={`w-full p-4 pl-6 text-lg border-2 rounded-xl outline-none transition-colors
                        ${feedback === 'correct' ? 'border-emerald-500 bg-emerald-50 text-emerald-900' : 
                          feedback === 'wrong' ? 'border-red-500 bg-red-50 text-red-900' : 'border-gray-200 focus:border-indigo-500'}
                    `}
                    autoFocus
                />
                <button type="submit" className="hidden">Проверить</button>
            </form>
            
            <p className="mt-4 text-slate-400 text-sm">Нажмите Enter для проверки</p>
        </div>
    );
}

// --- УПРАЖНЕНИЕ 4: Заполнение пропусков (Генерация через API) ---
function Exercise4({ words, settings }) {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(false);
    const [selectedOption, setSelectedOption] = useState(null);
    const [isCorrect, setIsCorrect] = useState(null);
    const [targetWord, setTargetWord] = useState('');

    const generateTask = useCallback(async () => {
        setLoading(true);
        setData(null);
        setSelectedOption(null);
        setIsCorrect(null);
        
        // Берем случайное слово
        const word = words[Math.floor(Math.random() * words.length)].en;
        setTargetWord(word);

        const prompt = `Уровень студента: ${settings.level}. 
Студент знает времена: ${settings.tenses.join(', ')}. 
Целевое слово: "${word}". 
Сгенерируй одно предложение на английском языке, которое подходит для этого уровня и использует только знакомые времена. Предложение должно содержать слово "${word}". 
Замени слово "${word}" на "___". 
Придумай 4 неправильных, но похожих по контексту или грамматике варианта ответа (слова). В итоге должно быть 5 вариантов (1 правильный и 4 неправильных). 
Верни результат строго в формате JSON без markdown разметки.`;

        const schema = {
            type: "OBJECT",
            properties: {
                sentence: { type: "STRING", description: "Предложение с пропусками '___'" },
                options: { type: "ARRAY", items: { type: "STRING" }, description: "5 вариантов ответа, включая правильный" },
                correct: { type: "STRING", description: "Правильный вариант ответа (само слово)" }
            },
            required: ["sentence", "options", "correct"]
        };

        try {
            const result = await generateContent(prompt, schema, settings.userApiKey);
            // Перемешиваем опции
            result.options = result.options.sort(() => Math.random() - 0.5);
            setData(result);
        } catch (error) {
            console.error("API Error:", error);
            alert("Ошибка при генерации. Попробуйте еще раз.");
        } finally {
            setLoading(false);
        }
    }, [words, settings]);

    useEffect(() => {
        generateTask();
    }, [generateTask]);

    const handleSelect = (opt) => {
        if (isCorrect !== null) return; // Уже ответили
        setSelectedOption(opt);
        setIsCorrect(opt === data.correct);
    };

    return (
        <div className="bg-white rounded-3xl shadow-lg p-8 max-w-2xl mx-auto">
            <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-slate-800">Заполнение пропусков</h2>
                <div className="px-3 py-1 bg-amber-100 text-amber-800 rounded-full text-xs font-bold uppercase tracking-wide">
                    Уровень: {settings.level}
                </div>
            </div>

            {loading || !data ? (
                <div className="py-20 flex flex-col items-center justify-center text-slate-500">
                    <Loader2 className="w-12 h-12 animate-spin mb-4 text-indigo-600" />
                    <p>Нейросеть генерирует контекст...</p>
                </div>
            ) : (
                <>
                    <p className="text-slate-500 text-sm mb-4">Выберите подходящее по смыслу слово:</p>
                    <div className="text-2xl leading-relaxed text-slate-800 font-medium mb-10 p-6 bg-slate-50 rounded-2xl border border-slate-100">
                        {data.sentence.split('___').map((part, i, arr) => (
                            <React.Fragment key={i}>
                                {part}
                                {i < arr.length - 1 && (
                                    <span className={`inline-block px-4 mx-1 border-b-2 font-bold 
                                        ${isCorrect === true ? 'text-emerald-600 border-emerald-600' : 
                                          isCorrect === false ? 'text-red-500 border-red-500' : 'text-indigo-600 border-indigo-300'}`}
                                    >
                                        {selectedOption ? selectedOption : '___'}
                                    </span>
                                )}
                            </React.Fragment>
                        ))}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-8">
                        {data.options.map((opt, i) => {
                            let btnStyle = "bg-white border-2 border-slate-200 text-slate-700 hover:border-indigo-400";
                            if (selectedOption !== null) {
                                if (opt === data.correct) {
                                    btnStyle = "bg-emerald-50 border-emerald-500 text-emerald-700 font-bold";
                                } else if (opt === selectedOption && !isCorrect) {
                                    btnStyle = "bg-red-50 border-red-500 text-red-700";
                                } else {
                                    btnStyle = "bg-white border-slate-200 text-slate-400 opacity-50";
                                }
                            }
                            return (
                                <button 
                                    key={i}
                                    onClick={() => handleSelect(opt)}
                                    disabled={selectedOption !== null}
                                    className={`p-4 rounded-xl text-lg transition-all ${btnStyle}`}
                                >
                                    {opt}
                                </button>
                            );
                        })}
                    </div>

                    {selectedOption !== null && (
                        <div className="flex justify-center animate-in fade-in zoom-in duration-300">
                            <button onClick={generateTask} className="bg-indigo-600 text-white px-8 py-3 rounded-xl font-medium hover:bg-indigo-700 transition flex items-center">
                                Следующее предложение <ArrowRight className="w-5 h-5 ml-2" />
                            </button>
                        </div>
                    )}
                </>
            )}
        </div>
    );
}

// --- УПРАЖНЕНИЕ 5: Активный перевод предложений ---
function Exercise5({ words, settings }) {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(false);
    const [checking, setChecking] = useState(false);
    const [input, setInput] = useState('');
    const [result, setResult] = useState(null);

    const generateTask = useCallback(async () => {
        setLoading(true);
        setData(null);
        setInput('');
        setResult(null);
        
        // Выбираем 1-2 случайных слова
        const shuffledWords = [...words].sort(() => Math.random() - 0.5).slice(0, 2);
        const targetWords = shuffledWords.map(w => w.en);

        const prompt = `Уровень студента: ${settings.level}. 
Студент знает времена: ${settings.tenses.join(', ')}. 
Студент учит слова: ${targetWords.join(', ')}. 
Сгенерируй одно осмысленное предложение на РУССКОМ языке. При переводе этого предложения на английский, студент должен будет использовать грамматику выбранного уровня и времен, а также обязательно использовать слова: ${targetWords.join(', ')}.
Верни результат строго в формате JSON.`;

        const schema = {
            type: "OBJECT",
            properties: {
                russianSentence: { type: "STRING", description: "Предложение на русском для перевода" },
                targetEnglishWordsUsed: { type: "ARRAY", items: { type: "STRING" }, description: "Английские слова из списка, которые ожидаются в ответе" }
            },
            required: ["russianSentence", "targetEnglishWordsUsed"]
        };

        try {
            const res = await generateContent(prompt, schema, settings.userApiKey);
            setData(res);
        } catch (error) {
            console.error("API Error:", error);
            alert("Ошибка генерации.");
        } finally {
            setLoading(false);
        }
    }, [words, settings]);

    useEffect(() => {
        generateTask();
    }, [generateTask]);

    const checkTranslation = async () => {
        if (!input.trim()) return;
        setChecking(true);

        const prompt = `Студент (уровень ${settings.level}) перевел русское предложение "${data.russianSentence}" на английский язык так: "${input}". 
Ожидалось обязательное использование слов: ${data.targetEnglishWordsUsed.join(', ')}.
Оцени правильность перевода, учитывая допустимые грамматические вариации, синонимы, а также уровень студента. Мелкие опечатки можно простить, но указать на них.
Верни результат проверки в формате JSON.`;

        const schema = {
            type: "OBJECT",
            properties: {
                isCorrect: { type: "BOOLEAN", description: "Справился ли студент в целом (true/false)?" },
                feedback: { type: "STRING", description: "Твой комментарий на русском: похвала, указание на ошибки, правильный эталонный вариант перевода." }
            },
            required: ["isCorrect", "feedback"]
        };

        try {
            const res = await generateContent(prompt, schema, settings.userApiKey);
            setResult(res);
        } catch (error) {
            console.error("API Error:", error);
            alert("Ошибка проверки.");
        } finally {
            setChecking(false);
        }
    };

    return (
        <div className="bg-white rounded-3xl shadow-lg p-8 max-w-3xl mx-auto">
            <div className="flex justify-between items-center mb-8">
                <h2 className="text-2xl font-bold text-slate-800">Активный перевод</h2>
                <div className="px-3 py-1 bg-emerald-100 text-emerald-800 rounded-full text-xs font-bold uppercase tracking-wide flex items-center gap-2">
                    Уровень: {settings.level}
                </div>
            </div>

            {loading || !data ? (
                <div className="py-20 flex flex-col items-center justify-center text-slate-500">
                    <Loader2 className="w-12 h-12 animate-spin mb-4 text-indigo-600" />
                    <p>Составляем предложение для вас...</p>
                </div>
            ) : (
                <div className="space-y-6">
                    <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100">
                        <p className="text-sm text-slate-500 mb-2 uppercase tracking-wide font-semibold">Переведите на английский:</p>
                        <p className="text-2xl font-medium text-slate-800 leading-snug">{data.russianSentence}</p>
                        <div className="mt-4 flex gap-2">
                            <span className="text-sm text-slate-400">Используйте слова:</span>
                            {data.targetEnglishWordsUsed.map(w => (
                                <span key={w} className="text-sm font-semibold text-indigo-600 bg-indigo-50 px-2 rounded">{w}</span>
                            ))}
                        </div>
                    </div>

                    <textarea
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        placeholder="Type your translation here..."
                        className="w-full p-5 border-2 border-slate-200 rounded-2xl outline-none focus:border-indigo-500 text-lg transition-colors min-h-[120px] resize-none"
                        disabled={result !== null || checking}
                    />

                    {!result ? (
                        <button 
                            onClick={checkTranslation}
                            disabled={!input.trim() || checking}
                            className="w-full bg-indigo-600 text-white py-4 rounded-xl font-bold text-lg hover:bg-indigo-700 transition flex items-center justify-center disabled:opacity-50"
                        >
                            {checking ? <><Loader2 className="w-5 h-5 animate-spin mr-2" /> Проверяем...</> : 'Проверить перевод'}
                        </button>
                    ) : (
                        <div className={`p-6 rounded-2xl animate-in slide-in-from-bottom-4 duration-500 ${result.isCorrect ? 'bg-emerald-50 border border-emerald-200' : 'bg-red-50 border border-red-200'}`}>
                            <div className="flex items-start">
                                {result.isCorrect ? (
                                    <Check className="w-8 h-8 text-emerald-500 mr-3 shrink-0" />
                                ) : (
                                    <X className="w-8 h-8 text-red-500 mr-3 shrink-0" />
                                )}
                                <div>
                                    <h4 className={`text-lg font-bold mb-2 ${result.isCorrect ? 'text-emerald-800' : 'text-red-800'}`}>
                                        {result.isCorrect ? 'Отличная работа!' : 'Есть ошибки'}
                                    </h4>
                                    <p className="text-slate-700 leading-relaxed">{result.feedback}</p>
                                </div>
                            </div>
                            
                            <button 
                                onClick={generateTask}
                                className="mt-6 bg-white border border-slate-300 text-slate-700 px-6 py-3 rounded-xl font-medium hover:bg-slate-50 transition w-full"
                            >
                                Следующее предложение
                            </button>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
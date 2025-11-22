import React, { useState } from 'react';

const QuestionSelectorModal = ({ 
    isOpen, 
    onClose, 
    allQuestions, 
    currentSlot,
    onSaveManualSelection,
    manuallySelectedQId,
    currentPaperSubject
}) => {
    if (!isOpen || !currentSlot) return null;

    const { module, difficulty, marks, id: slotId, index } = currentSlot;
    
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedId, setSelectedId] = useState(manuallySelectedQId || null);
    
    // Filter questions based ONLY on the current subject of the paper being generated
    const availablePool = allQuestions.filter(q => 
        q.subject === currentPaperSubject
    );

    const filteredAndSearchedQuestions = availablePool.filter(q => 
        q.text.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const handleToggleSelect = (qId) => {
        setSelectedId(prev => prev === qId ? null : qId);
    };

    const handleSave = () => {
        onSaveManualSelection(slotId, selectedId);
        onClose();
    };

    const currentCount = selectedId ? 1 : 0;

    return (
        <div className="fixed inset-0 bg-gray-900 bg-opacity-75 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col">
                <div className="p-5 border-b flex justify-between items-center sticky top-0 bg-white rounded-t-xl">
                    <h3 className="text-2xl font-bold text-indigo-700">
                        Select Question for Slot Q.{index + 1}
                    </h3>
                    <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-3xl font-light">
                        &times;
                    </button>
                </div>

                <div className="p-5 bg-indigo-50 border-b border-indigo-200 text-sm font-medium">
                    <p>
                        <span className="font-bold ml-1">Module {module}</span>, 
                        <span className="font-bold ml-1">{difficulty}</span>, 
                        <span className="font-bold ml-1 text-red-600">Marks Assigned: {marks}</span>
                    </p>
                    <p className="mt-1 text-sm text-indigo-700 font-semibold">
                        (Showing all questions for <span className="font-bold">{currentPaperSubject}</span>. Selection overrides Module/Difficulty criteria.)
                    </p>
                    <p className={`mt-2 font-semibold ${currentCount === 1 ? 'text-green-600' : 'text-yellow-700'}`}>
                        Status: {currentCount} of 1 selected manually.
                    </p>
                </div>
                
               <div className="p-5 overflow-y-auto flex-1 space-y-4"> 
                    <input
                        type="text"
                        placeholder="Search question text..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full p-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500"
                    />
                    <p className="text-sm text-gray-500">Showing {filteredAndSearchedQuestions.length} questions matching subject and search.</p>

                    {filteredAndSearchedQuestions.length === 0 ? (
                        <p className="text-center text-gray-500 py-10">No questions match the search or the current subject.</p>
                    ) : (
                        <div className="space-y-3">
                            {filteredAndSearchedQuestions.map(q => (
                                <div 
                                    key={q.id} 
                                    onClick={() => handleToggleSelect(q.id)}
                                    className={`p-3 border rounded-lg cursor-pointer transition duration-150 flex items-start gap-3 ${
                                        selectedId === q.id
                                            ? 'bg-indigo-100 border-indigo-500 shadow-md'
                                            : 'bg-white hover:bg-gray-50 border-gray-200'
                                    }`}
                                >
                                    <input
                                        type="radio"
                                        name="question-select"
                                        checked={selectedId === q.id}
                                        readOnly
                                        className="mt-1 h-5 w-5 text-indigo-600 border-gray-300 rounded-full focus:ring-indigo-500"
                                    />
                                    <div className="flex-1">
                                        <p className="text-sm font-medium text-gray-800">{q.text}</p>
                                        <p className="text-xs text-gray-500">
                                            ID: {q.id} | Mod {q.module}, {q.difficulty} | Stored Marks: {q.marks}
                                        </p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                <div className="p-5 border-t sticky bottom-0 bg-white rounded-b-xl flex justify-end">
                    <button
                        onClick={handleSave}
                        className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 font-semibold"
                    >
                        Save Selection ({currentCount} Q)
                    </button>
                </div>
            </div>
        </div>
    );
};

export default QuestionSelectorModal;
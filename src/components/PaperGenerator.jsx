import React, { useCallback, useEffect, useState } from 'react';
import QuestionSelectorModal from './QuestionSelectorModal';
import InputGroup from './InputGroup';
import { shuffleArray } from '../utils/shuffleArray';
import { subjects } from '../constants';

const createInitialSlot = (idNum) => ({
    id: `s${idNum}`, 
    index: idNum - 1,
    module: '1', 
    difficulty: 'Easy', 
    marks: 5
});

const PaperGenerator = ({ questions, setCurrentView }) => {
    const initialSlots = [createInitialSlot(1), createInitialSlot(2), createInitialSlot(3)];
    
    const [params, setParams] = useState({
        subject: 'DBMS',
        slots: initialSlots
    });
    
    const currentTotalMarks = params.slots.reduce((acc, slot) => acc + slot.marks, 0);

    const [manualSelections, setManualSelections] = useState({});

    const [isSelectorModalOpen, setIsSelectorModalOpen] = useState(false);
    const [currentSlot, setCurrentSlot] = useState(null);

    const [paperSets, setPaperSets] = useState([]);
    const [activeSetId, setActiveSetId] = useState(null);
    const [generationError, setGenerationError] = useState('');
    
    useEffect(() => {
      try {
        const raw = sessionStorage.getItem('paperSets');
        if (raw) {
          setPaperSets(JSON.parse(raw));
          const parsed = JSON.parse(raw);
          if (parsed.length) setActiveSetId(parsed[0].id);
        }
      } catch (e) { /* ignore */ }
    }, []);

    useEffect(() => {
      try { sessionStorage.setItem('paperSets', JSON.stringify(paperSets)); } catch (e) {}
    }, [paperSets]);

    const getNextSetId = (sets) => {
      const nums = sets.map(s => parseInt(s.id.replace(/^Set-/, '')) || 0);
      const next = (Math.max(0, ...nums) + 1);
      return `Set-${next}`;
    };

    const openSelectorModal = (slot) => {
      setCurrentSlot(slot);
      setIsSelectorModalOpen(true);
    };

    const handleSaveManualSelection = (slotId, selectedQId) => {
      setManualSelections(prev => {
        const copy = { ...prev };
        if (selectedQId) copy[slotId] = selectedQId;
        else delete copy[slotId];
        return copy;
      });
    };

    const handleParamChange = (e) => {
      const { name, value } = e.target;
      setParams(prev => ({ ...prev, [name]: value }));
      // clear manual selections when subject changes
      if (name === 'subject') setManualSelections({});
    };

    const handleSlotChange = (slotId, field, value) => {
      setParams(prev => ({
        ...prev,
        slots: prev.slots.map(s => s.id === slotId ? ({ ...s, [field]: value }) : s)
      }));
      // if marks changed, keep manual selection but it's up to user to validate
    };
    
    const handleAddSlot = () => {
      setParams(prev => {
        const nextIndex = prev.slots.length + 1;
        return { ...prev, slots: [...prev.slots, createInitialSlot(nextIndex)] };
      });
    };
    
    const handleRemoveSlot = (slotId) => {
      setParams(prev => ({ ...prev, slots: prev.slots.filter(s => s.id !== slotId) }));
      setManualSelections(prev => {
        const copy = { ...prev };
        delete copy[slotId];
        return copy;
      });
    };

    const generatePaperSet = useCallback(() => {
      setGenerationError('');
      const usedIds = new Set();
      const selectedQuestions = [];

      for (const slot of params.slots) {
        // manual selection
        if (manualSelections[slot.id]) {
          const q = questions.find(x => x.id === manualSelections[slot.id]);
          if (!q || q.subject !== params.subject) {
            return { error: `Manual selection for slot ${slot.index + 1} is invalid for subject ${params.subject}` };
          }
          if (usedIds.has(q.id)) return { error: `Duplicate manual selection ${q.id}` };
          usedIds.add(q.id);
          selectedQuestions.push({ ...q, marks: slot.marks });
          continue;
        }

        // candidate pool matching subject first
        let pool = questions.filter(q => q.subject === params.subject);

        // progressive relaxation: exact module+difficulty, then module only, then difficulty only, then any subject match
        let candidates = pool.filter(q => q.module === slot.module && q.difficulty === slot.difficulty && !usedIds.has(q.id));
        if (candidates.length === 0) {
          candidates = pool.filter(q => q.module === slot.module && !usedIds.has(q.id));
        }
        if (candidates.length === 0) {
          candidates = pool.filter(q => q.difficulty === slot.difficulty && !usedIds.has(q.id));
        }
        if (candidates.length === 0) {
          candidates = pool.filter(q => !usedIds.has(q.id));
        }
        if (candidates.length === 0) {
          return { error: `Not enough questions available for slot ${slot.index + 1} (subject ${params.subject})` };
        }

        const chosen = shuffleArray(candidates)[0];
        usedIds.add(chosen.id);
        selectedQuestions.push({ ...chosen, marks: slot.marks });
      }

      const totalMarks = selectedQuestions.reduce((a, b) => a + (b.marks || 0), 0);
      const newSet = {
        id: getNextSetId(paperSets),
        params: { ...params },
        questions: selectedQuestions,
        totalMarks,
        time: new Date().toLocaleString()
      };
      return { set: newSet };
    }, [questions, params, manualSelections, paperSets]);

    const handleGenerate = () => {
      const result = generatePaperSet();
      if (result.error) {
        setGenerationError(result.error);
        return;
      }
      setPaperSets(prev => [result.set, ...prev]);
      setActiveSetId(result.set.id);
      setGenerationError('');
    };
    
    const handleDownload = () => {
      const active = paperSets.find(p => p.id === activeSetId);
      if (!active) return;
      const lines = [
        `Paper Set: ${active.id}`,
        `Subject: ${active.params.subject}`,
        `Total Marks: ${active.totalMarks}`,
        `Generated At: ${active.time}`,
        '',
        ...active.questions.map((q, idx) => `Q.${idx+1} (${q.marks} Marks) - ${q.text} [ID:${q.id} | Mod ${q.module} | ${q.difficulty}]`)
      ];
      const blob = new Blob([lines.join('\n')], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${active.id}.txt`;
      a.click();
      URL.revokeObjectURL(url);
    };

    const activePaper = paperSets.find(p => p.id === activeSetId) || null;

    return (
        <div className="p-6 bg-white rounded-xl shadow-2xl space-y-8 max-w-7xl mx-auto">
            
            <QuestionSelectorModal
                isOpen={isSelectorModalOpen}
                onClose={() => setIsSelectorModalOpen(false)}
                allQuestions={questions}
                currentSlot={currentSlot}
                onSaveManualSelection={handleSaveManualSelection}
                manuallySelectedQId={currentSlot ? manualSelections[currentSlot.id] : null}
                currentPaperSubject={params.subject}
            />

            <h2 className="text-3xl font-extrabold text-indigo-700 border-b pb-2 flex justify-between items-center">
                Paper Generation Studio
                <button
                    onClick={() => setCurrentView('bank')}
                    className="px-4 py-1 text-sm bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
                >
                    &larr; Back to Bank
                </button>
            </h2>
            
            <div className="border border-indigo-200 p-5 rounded-xl bg-indigo-50">
                <h3 className="text-xl font-semibold text-indigo-600 mb-4">Paper Parameters</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
                    <InputGroup label="Subject">
                        <select name="subject" value={params.subject} onChange={handleParamChange} className="input-field">
                            {subjects.map(s => <option key={s} value={s}>{s}</option>)}
                        </select>
                    </InputGroup>

                    <InputGroup label="Calculated Total Marks (Based on slots below)">
                        <span className="input-field bg-white font-semibold text-gray-800">
                            {currentTotalMarks} Marks ({params.slots.length} Questions)
                        </span>
                    </InputGroup>
                    <div className="flex items-end">
                        <button
                            onClick={handleGenerate}
                            className="w-full bg-green-600 text-white py-2 rounded-lg hover:bg-green-700 transition duration-150 shadow-md font-semibold"
                        >
                            Generate New Set
                        </button>
                    </div>
                </div>

                <h4 className="text-lg font-medium text-gray-700 mb-2">Individual Question Slots</h4>
                <div className="overflow-x-auto rounded-lg shadow border bg-white">
                    <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-100">
                            <tr>
                                <th className="table-header w-1/12">Q No.</th>
                                <th className="table-header w-1/4">Module</th>
                                <th className="table-header w-1/4">Difficulty</th>
                                <th className="table-header w-1/6">Marks (1-10)</th>
                                <th className="table-header w-1/6">Selection</th>
                                <th className="table-header w-1/12">Remove</th>
                            </tr>
                        </thead>
                        <tbody>
                            {params.slots.map((slot, index) => (
                              <tr key={slot.id} className="border-b">
                                <td className="px-4 py-3">{index + 1}</td>
                                <td className="px-4 py-3">
                                  <select value={slot.module} onChange={(e) => handleSlotChange(slot.id, 'module', e.target.value)} className="input-field">
                                    {['1','2','3','4','5'].map(m => <option key={m} value={m}>{m}</option>)}
                                  </select>
                                </td>
                                <td className="px-4 py-3">
                                  <select value={slot.difficulty} onChange={(e) => handleSlotChange(slot.id, 'difficulty', e.target.value)} className="input-field">
                                    {['Easy','Medium','Hard'].map(d => <option key={d} value={d}>{d}</option>)}
                                  </select>
                                </td>
                                <td className="px-4 py-3">
                                  <select value={slot.marks} onChange={(e) => handleSlotChange(slot.id, 'marks', parseInt(e.target.value))} className="input-field">
                                    {Array.from({length:10},(_,i)=>i+1).map(m => <option key={m} value={m}>{m}</option>)}
                                  </select>
                                </td>
                                <td className="px-4 py-3">
                                  <div className="flex items-center gap-2">
                                    <button onClick={() => openSelectorModal(slot)} className="px-3 py-1 text-sm bg-indigo-600 text-white rounded">Select</button>
                                    <div className="text-sm text-gray-600">
                                      {manualSelections[slot.id] ? `Manual: ${manualSelections[slot.id]}` : 'Auto'}
                                    </div>
                                  </div>
                                </td>
                                <td className="px-4 py-3">
                                  <button onClick={() => handleRemoveSlot(slot.id)} className="text-red-600">Remove</button>
                                </td>
                              </tr>
                            ))}
                        </tbody>
                    </table>
                    <button 
                        onClick={handleAddSlot}
                        className="w-full py-2 bg-gray-100 hover:bg-gray-200 text-indigo-600 font-semibold text-sm rounded-b-lg"
                    >
                        + Add Question Slot
                    </button>
                </div>
                {generationError && (
                    <div className="mt-4 p-3 bg-red-100 text-red-700 rounded-lg font-medium">
                        {generationError}
                    </div>
                )}
            </div>

            {paperSets.length > 0 && (
                <div className="space-y-4">
                    <h3 className="text-2xl font-semibold text-gray-700">Generated Paper Sets</h3>

                    <div className="flex border-b border-gray-200 overflow-x-auto">
                        {paperSets.map(set => (
                            <button
                                key={set.id}
                                onClick={() => setActiveSetId(set.id)}
                                className={`px-4 py-2 text-sm font-medium transition duration-150 ${
                                    set.id === activeSetId
                                        ? 'border-b-2 border-indigo-600 text-indigo-700 bg-gray-50'
                                        : 'text-gray-500 hover:text-gray-700 hover:bg-gray-100'
                                }`}
                            >
                                {set.id}
                            </button>
                        ))}
                    </div>

                    {activePaper && (
                        <div className="border border-gray-300 p-6 rounded-lg bg-white shadow-inner">
                            <div className="flex justify-between items-center mb-4">
                                <h4 className="text-xl font-bold text-gray-800">
                                    {activePaper.id} Preview (Total Questions: {activePaper.questions.length})
                                </h4>
                                <button
                                    onClick={handleDownload}
                                    className="px-4 py-2 bg-indigo-500 text-white rounded-lg hover:bg-indigo-600 transition duration-150 shadow-md"
                                >
                                    Download (.txt)
                                </button>
                            </div>
                            
                            <div className="text-sm border-b pb-4 mb-4">
                                <p><strong>Subject:</strong> {activePaper.params.subject}</p>
                                <p><strong>Total Marks:</strong> {activePaper.totalMarks} | <strong>Time:</strong> 3 Hours (Simulated)</p>
                                <p className="text-xs text-gray-500 mt-2">Questions were generated based on individual slot criteria at {activePaper.time}.</p>
                            </div>

                            <div className="space-y-4">
                                {activePaper.questions.map((q, index) => (
                                    <div key={q.id} className="p-3 border-l-4 border-gray-200 bg-gray-50 rounded-r-md hover:bg-gray-100 transition duration-100">
                                        <p className="font-semibold text-gray-900">
                                            Q.{index + 1}. ({q.marks} Marks)
                                        </p>
                                        <p className="ml-4 text-gray-700">
                                            {q.text}
                                            <span className="text-xs ml-3 text-indigo-500">
                                                [Module {q.module} / {q.difficulty} | Original Q Bank Marks: {q.marks}]
                                            </span>
                                        </p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            )}
            
            {paperSets.length === 0 && (
                <div className="p-12 text-center text-gray-500 border-dashed border-2 border-gray-300 rounded-xl">
                    <p className="text-lg font-medium">Define your question slots above and click "Generate New Set" to begin.</p>
                </div>
            )}
        </div>
    );
};

export default PaperGenerator;
import React, { useState } from 'react';
import InputGroup from './InputGroup';
import { subjects, modules, difficulties, allSubjects, allDifficulties } from '../constants';

const QuestionBankManager = ({ questions, setQuestions, setCurrentView }) => {
  const defaultNewQuestionState = {
    text: '', subject: 'DBMS', module: '1', marks: 5, difficulty: 'Easy'
  };
  const [newQuestion, setNewQuestion] = useState(defaultNewQuestionState);
  const [editingQuestionId, setEditingQuestionId] = useState(null);
  
  const [filter, setFilter] = useState({ subject: 'All', difficulty: 'All' });
  const [message, setMessage] = useState('');
  const [deleteMessage, setDeleteMessage] = useState(''); 

  const resetForm = () => {
      setNewQuestion(defaultNewQuestionState);
      setEditingQuestionId(null);
      setMessage('');
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setNewQuestion(prev => ({ ...prev, [name]: name === 'marks' ? parseInt(value) : value }));
  };

  const handleEditClick = (question) => {
      setEditingQuestionId(question.id);
      setNewQuestion({ ...question });
      setMessage(`Editing Question ID: ${question.id}`);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (editingQuestionId) {
      setQuestions(prev => prev.map(q => q.id === editingQuestionId ? { ...newQuestion, id: editingQuestionId } : q));
      setMessage(`Updated Question ${editingQuestionId}`);
    } else {
      // create new id
      const nextId = `q${String(Math.max(0, ...questions.map(q => parseInt(q.id.replace(/^q/, '') || 0))) + 1).padStart(3, '0')}`;
      setQuestions(prev => [{ ...newQuestion, id: nextId }, ...prev]);
      setMessage(`Added Question ${nextId}`);
    }
    resetForm();
  };
  
  const handleDeleteQuestion = (id) => {
    setQuestions(prev => prev.filter(q => q.id !== id));
    setDeleteMessage(`Deleted question ${id}`);
    setTimeout(() => setDeleteMessage(''), 3000);
    if (editingQuestionId === id) resetForm();
  };

  const filteredQuestions = questions.filter(q => {
    if (filter.subject !== 'All' && q.subject !== filter.subject) return false;
    if (filter.difficulty !== 'All' && q.difficulty !== filter.difficulty) return false;
    return true;
  });

  return (
    <div className="p-6 bg-white rounded-xl shadow-2xl space-y-8 max-w-7xl mx-auto">
      <h2 className="text-3xl font-extrabold text-indigo-700 border-b pb-2">
        Question Bank Management
      </h2>

      {message && (
        <div className={`p-3 rounded-lg font-medium ${editingQuestionId ? 'bg-yellow-100 text-yellow-700' : 'bg-green-100 text-green-700'}`}>
          {message}
        </div>
      )}
      {deleteMessage && (
        <div className="p-3 bg-red-100 text-red-700 rounded-lg font-medium">
          {deleteMessage}
        </div>
      )}

      <div className="border border-indigo-200 p-5 rounded-xl bg-indigo-50">
        <h3 className="text-xl font-semibold text-indigo-600 mb-4">
            {editingQuestionId ? `Edit Question ID: ${editingQuestionId}` : 'Add New Question'}
        </h3>
        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-6 gap-4">
          <div className="md:col-span-6">
            <label className="block text-sm font-medium text-gray-700 mb-1">Question Text</label>
            <textarea
              name="text"
              value={newQuestion.text}
              onChange={handleInputChange}
              rows="2"
              className="w-full p-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 transition duration-150"
              placeholder="Enter the complete question text here..."
              required
            ></textarea>
          </div>
          
          <InputGroup label="Subject">
            <select name="subject" value={newQuestion.subject} onChange={handleInputChange} className="input-field">
              {subjects.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </InputGroup>
          
          <InputGroup label="Module">
            <select name="module" value={newQuestion.module} onChange={handleInputChange} className="input-field">
              {modules.map(m => <option key={m} value={m}>{m}</option>)}
            </select>
          </InputGroup>
          
          <InputGroup label="Marks (1-10)">
            <select name="marks" value={newQuestion.marks} onChange={handleInputChange} className="input-field">
              {Array.from({length:10},(_,i)=>i+1).map(m => <option key={m} value={m}>{m}</option>)}
            </select>
          </InputGroup>
          
          <InputGroup label="Difficulty">
            <select name="difficulty" value={newQuestion.difficulty} onChange={handleInputChange} className="input-field">
              {difficulties.map(d => <option key={d} value={d}>{d}</option>)}
            </select>
          </InputGroup>

          <InputGroup label="Ref Image (Optional)">
            <input type="file" className="text-sm pt-2 w-full text-gray-500 file:mr-4 file:py-1 file:px-2 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100" />
          </InputGroup>
          
          <div className="md:col-span-1 flex items-end space-x-2">
            <button
              type="submit"
              className={`w-full py-2 rounded-lg transition duration-150 shadow-md font-semibold ${
                editingQuestionId ? 'bg-yellow-600 text-white hover:bg-yellow-700' : 'bg-indigo-600 text-white hover:bg-indigo-700'
              }`}
            >
              {editingQuestionId ? 'Save Changes' : 'Add Question'}
            </button>
            {editingQuestionId && (
                <button
                    type="button"
                    onClick={resetForm}
                    className="py-2 px-4 bg-gray-300 text-gray-800 rounded-lg hover:bg-gray-400 transition duration-150 shadow-md font-semibold"
                >
                    Cancel
                </button>
            )}
          </div>
        </form>
      </div>

      <div className="space-y-4">
        <h3 className="text-2xl font-semibold text-gray-700">Question Bank ({questions.length} Total)</h3>

        <div className="flex flex-wrap gap-4 items-center p-4 bg-gray-50 rounded-lg border">
            <p className="font-medium text-gray-700">Filter By:</p>
            <InputGroup label="Subject">
              <select 
                value={filter.subject} 
                onChange={(e) => setFilter(prev => ({ ...prev, subject: e.target.value }))}
                className="input-field-sm"
              >
                {allSubjects.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </InputGroup>
            
            <InputGroup label="Difficulty">
              <select 
                value={filter.difficulty} 
                onChange={(e) => setFilter(prev => ({ ...prev, difficulty: e.target.value }))}
                className="input-field-sm"
              >
                {allDifficulties.map(d => <option key={d} value={d}>{d}</option>)}
              </select>
            </InputGroup>
            <p className="text-sm text-gray-500 ml-4">Showing {filteredQuestions.length} questions.</p>
        </div>

        <div className="overflow-x-auto rounded-lg shadow-lg border">
          <div className="max-h-96 overflow-y-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-200 sticky top-0">
                <tr>
                  <th className="table-header">ID</th>
                  <th className="table-header w-1/2">Question</th>
                  <th className="table-header">Subject</th>
                  <th className="table-header">Module</th>
                  <th className="table-header">Marks</th>
                  <th className="table-header">Difficulty</th>
                  <th className="table-header text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-100">
                {filteredQuestions.map((q) => (
                  <tr key={q.id} className="hover:bg-gray-50">
                    <td className="table-data font-mono text-xs text-gray-600">{q.id}</td>
                    <td className="table-data text-sm">{q.text}</td>
                    <td className="table-data text-center">{q.subject}</td>
                    <td className="table-data text-center">{q.module}</td>
                    <td className="table-data font-semibold text-center">{q.marks}</td>
                    <td className={`table-data text-center font-medium ${
                        q.difficulty === 'Easy' ? 'text-green-600' : 
                        q.difficulty === 'Medium' ? 'text-yellow-600' : 'text-red-600'
                    }`}>
                      {q.difficulty}
                    </td>
                    <td className="table-data text-center">
                      <div className="flex justify-center space-x-3">
                        <button
                            onClick={() => handleEditClick(q)}
                            className="text-indigo-500 hover:text-indigo-700 font-semibold text-sm transition duration-150"
                            title="Edit Question"
                        >
                            Edit
                        </button>
                        <button
                            onClick={() => handleDeleteQuestion(q.id)}
                            className="text-red-500 hover:text-red-700 font-bold text-lg transition duration-150"
                            title="Delete Question"
                        >
                            &times;
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredQuestions.length === 0 && (
                    <tr>
                      <td colSpan="7" className="py-8 text-center text-gray-500">
                        No questions match the current filters.
                      </td>
                    </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default QuestionBankManager;
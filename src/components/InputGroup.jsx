import React from 'react';

const InputGroup = ({ label, children }) => (
    <div className="flex flex-col">
        <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
        {children}
    </div>
);

export default InputGroup;
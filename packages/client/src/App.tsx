import { useState } from 'react';
import OfficeCanvas from './components/office/OfficeCanvas.js';
import EmployeePanel from './components/admin/EmployeePanel.js';

export default function App() {
  const [showPanel, setShowPanel] = useState(true);

  return (
    <div style={{ display: 'flex', width: '100%', height: '100%' }}>
      <div style={{ flex: 1, position: 'relative' }}>
        <OfficeCanvas />
        <button
          onClick={() => setShowPanel(!showPanel)}
          style={{
            position: 'absolute',
            top: 12,
            right: 12,
            padding: '8px 16px',
            background: '#16213e',
            color: '#eee',
            border: '1px solid #0f3460',
            borderRadius: 6,
            cursor: 'pointer',
            fontSize: 14,
            zIndex: 10,
          }}
        >
          {showPanel ? 'Hide Panel' : 'Show Panel'}
        </button>
      </div>
      {showPanel && <EmployeePanel />}
    </div>
  );
}

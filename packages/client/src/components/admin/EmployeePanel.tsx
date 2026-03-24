import { useState } from 'react';
import { useEmployees, useCreateEmployee, useDeleteEmployee } from '../../hooks/useEmployees.js';
import { useOfficeStore } from '../../stores/officeStore.js';
import type { Employee } from '@pixel-pals/shared';

const panelStyle: React.CSSProperties = {
  width: 320,
  height: '100%',
  background: '#16213e',
  borderLeft: '1px solid #0f3460',
  overflowY: 'auto',
  padding: 16,
  display: 'flex',
  flexDirection: 'column',
  gap: 12,
};

const cardStyle: React.CSSProperties = {
  background: '#1a1a3e',
  borderRadius: 8,
  padding: 12,
  border: '1px solid #2a2a5e',
};

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '6px 10px',
  background: '#0e0e1a',
  color: '#eee',
  border: '1px solid #2a2a5e',
  borderRadius: 4,
  fontSize: 13,
};

const btnStyle: React.CSSProperties = {
  padding: '6px 14px',
  background: '#0f3460',
  color: '#eee',
  border: 'none',
  borderRadius: 4,
  cursor: 'pointer',
  fontSize: 13,
};

function StatusDot({ behavior }: { behavior: string }) {
  const colors: Record<string, string> = {
    working: '#4a90d9',
    arriving: '#4ad98a',
    'walking-to-desk': '#4ad98a',
    break: '#d9d94a',
    'walking-to-break': '#d9d94a',
    wandering: '#d9a04a',
    leaving: '#d94a4a',
    gone: '#666',
  };
  return (
    <span
      style={{
        display: 'inline-block',
        width: 8,
        height: 8,
        borderRadius: '50%',
        background: colors[behavior] ?? '#666',
        marginRight: 6,
      }}
    />
  );
}

function EmployeeCard({ employee }: { employee: Employee }) {
  const characters = useOfficeStore((s) => s.characters);
  const deleteEmployee = useDeleteEmployee();
  const char = characters[employee.id];

  return (
    <div style={cardStyle}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <StatusDot behavior={char?.currentBehavior ?? 'gone'} />
          <strong>{employee.name}</strong>
        </div>
        <button
          onClick={() => { if (confirm(`Remove ${employee.name}?`)) deleteEmployee.mutate(employee.id); }}
          style={{ ...btnStyle, background: '#4a1a1a', fontSize: 11, padding: '3px 8px' }}
        >
          Remove
        </button>
      </div>
      <div style={{ fontSize: 12, color: '#888', marginTop: 4 }}>
        {employee.title} &middot; {employee.timezone}
      </div>
      <div style={{ fontSize: 11, color: '#666', marginTop: 2 }}>
        Room: {employee.assignedRoom} &middot; Desk: {employee.assignedDesk}
      </div>
      {char && char.present && (
        <div style={{ fontSize: 11, color: '#aaa', marginTop: 4 }}>
          Status: {char.currentBehavior}
        </div>
      )}
    </div>
  );
}

export default function EmployeePanel() {
  const { data: employees, isLoading } = useEmployees();
  const createEmployee = useCreateEmployee();
  const [newName, setNewName] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [newTimezone, setNewTimezone] = useState('America/New_York');

  const characters = useOfficeStore((s) => s.characters);
  const presentCount = Object.values(characters).filter((c) => c.present).length;

  const handleAdd = () => {
    if (!newName.trim()) return;
    createEmployee.mutate(
      { name: newName.trim(), title: newTitle.trim(), timezone: newTimezone },
      { onSuccess: () => { setNewName(''); setNewTitle(''); } }
    );
  };

  return (
    <div style={panelStyle}>
      <h2 style={{ fontSize: 18, margin: 0 }}>Pixel Pals</h2>
      <div style={{ fontSize: 12, color: '#888' }}>
        {presentCount} of {employees?.length ?? 0} in office
      </div>

      {/* Add Employee Form */}
      <div style={{ ...cardStyle, display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div style={{ fontSize: 13, fontWeight: 600 }}>Add Employee</div>
        <input
          style={inputStyle}
          placeholder="Name"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
        />
        <input
          style={inputStyle}
          placeholder="Title"
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
        />
        <select
          style={inputStyle}
          value={newTimezone}
          onChange={(e) => setNewTimezone(e.target.value)}
        >
          <option value="America/New_York">Eastern (New York)</option>
          <option value="America/Chicago">Central (Chicago)</option>
          <option value="America/Denver">Mountain (Denver)</option>
          <option value="America/Los_Angeles">Pacific (LA)</option>
          <option value="Europe/London">UK (London)</option>
          <option value="Europe/Chisinau">Moldova (Chisinau)</option>
          <option value="Europe/Skopje">Macedonia (Skopje)</option>
          <option value="Asia/Kolkata">India (Kolkata)</option>
        </select>
        <button style={btnStyle} onClick={handleAdd} disabled={createEmployee.isPending}>
          {createEmployee.isPending ? 'Adding...' : 'Add'}
        </button>
      </div>

      {/* Employee List */}
      <div style={{ fontSize: 13, fontWeight: 600 }}>Team ({employees?.length ?? 0})</div>
      {isLoading && <div style={{ fontSize: 12, color: '#666' }}>Loading...</div>}
      {employees?.map((emp) => (
        <EmployeeCard key={emp.id} employee={emp} />
      ))}
    </div>
  );
}

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import type { Employee, CreateEmployeeInput, UpdateEmployeeInput } from '@pixel-pals/shared';

const API = '/api/employees';

async function fetchEmployees(): Promise<Employee[]> {
  const res = await fetch(API);
  if (!res.ok) throw new Error('Failed to fetch employees');
  return res.json();
}

async function createEmployee(input: Partial<CreateEmployeeInput>): Promise<Employee> {
  const res = await fetch(API, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  if (!res.ok) throw new Error('Failed to create employee');
  return res.json();
}

async function updateEmployee({ id, ...data }: UpdateEmployeeInput & { id: string }): Promise<Employee> {
  const res = await fetch(`${API}/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error('Failed to update employee');
  return res.json();
}

async function deleteEmployee(id: string): Promise<void> {
  const res = await fetch(`${API}/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error('Failed to delete employee');
}

export function useEmployees() {
  return useQuery({ queryKey: ['employees'], queryFn: fetchEmployees });
}

export function useCreateEmployee() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createEmployee,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['employees'] }),
  });
}

export function useUpdateEmployee() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: updateEmployee,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['employees'] }),
  });
}

export function useDeleteEmployee() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: deleteEmployee,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['employees'] }),
  });
}

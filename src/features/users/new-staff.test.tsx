import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { expect, it, vi } from 'vitest';

const { push, createStaff } = vi.hoisted(() => ({ push: vi.fn(), createStaff: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));
vi.mock('@/features/identity/api', () => ({ createStaff }));

import { NewStaff } from './components/new-staff';

const type = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });

it('opens the new account and leaves nothing in the form, least of all the password', async () => {
  createStaff.mockResolvedValue({ id: 41 });
  render(
    <QueryClientProvider client={new QueryClient()}>
      <NewStaff />
    </QueryClientProvider>,
  );
  type('Full name', 'Tania Sultana');
  type('Phone number', '1712345678');
  type('First password', 'secret 12');
  fireEvent.click(screen.getByRole('button', { name: 'Create account' }));
  await waitFor(() => expect(push).toHaveBeenCalledWith('/ops/users/41'));
  expect(createStaff.mock.calls[0][0]).toMatchObject({ fullName: 'Tania Sultana', phone: '+8801712345678', role: 'SUPPORT', password: 'secret 12' });
  for (const label of ['Full name', 'Phone number', 'First password']) expect(screen.getByLabelText(label)).toHaveValue('');
});

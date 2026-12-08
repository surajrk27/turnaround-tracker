import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { buildView } from '../domain/schedule';
import { at, makeTask, makeTurnaround, NOW } from '../test/factories';
import type { TurnaroundActions } from '../state/TurnaroundContext';
import { TurnaroundDetail } from './TurnaroundDetail';

function setup() {
  const turnaround = makeTurnaround(
    [
      makeTask('a', [], 10, { status: 'done', actualStart: at(-20), actualEnd: at(-10) }),
      makeTask('b', ['a'], 10),
      makeTask('c', ['b'], 10),
    ],
    120,
    { onBlocks: at(-30) },
  );
  const actions: TurnaroundActions = {
    startTask: vi.fn(),
    completeTask: vi.fn(),
    reportDelay: vi.fn(),
  };

  render(
    <TurnaroundDetail
      view={buildView(turnaround, NOW)}
      now={NOW}
      actions={actions}
      onBack={() => {}}
    />,
  );
  return { actions, user: userEvent.setup() };
}

describe('<TurnaroundDetail>', () => {
  it('offers Start only on tasks whose dependencies are done', async () => {
    const { actions, user } = setup();

    expect(screen.queryByRole('button', { name: 'Start C' })).not.toBeInTheDocument();
    expect(screen.getByText(/waiting on B/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Start B' }));
    expect(actions.startTask).toHaveBeenCalledWith('t1', 'b');
  });

  it('submits a valid delay', async () => {
    const { actions, user } = setup();

    await user.type(screen.getByLabelText('Delay (minutes)'), '15');
    await user.click(screen.getByRole('button', { name: 'Record delay' }));

    expect(actions.reportDelay).toHaveBeenCalledWith('t1', 'b', 15, 'Crew shortage');
  });

  it('shows an accessible error for an invalid delay and does not submit', async () => {
    const { actions, user } = setup();

    await user.click(screen.getByRole('button', { name: 'Record delay' }));

    expect(screen.getByRole('alert')).toHaveTextContent(/between 1 and 120/i);
    expect(actions.reportDelay).not.toHaveBeenCalled();
  });
});

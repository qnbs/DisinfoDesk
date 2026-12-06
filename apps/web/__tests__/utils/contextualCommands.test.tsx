import { cleanup, render } from '@testing-library/react';
import { Compass, FilterX } from 'lucide-react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  clearContextualCommandsForTest,
  executeContextualCommand,
  getContextualCommandsSnapshot,
  registerContextualCommands,
  unregisterContextualCommands,
  useRegisterContextualCommands,
  type ContextualCommand,
} from '@/utils/contextualCommands';

afterEach(() => {
  cleanup();
  clearContextualCommandsForTest();
});

function makeCommand(id: string, order: number, execute = vi.fn()): ContextualCommand {
  return {
    id,
    title: `Command ${id}`,
    subtitle: 'View',
    aliases: [id],
    icon: Compass,
    order,
    execute,
  };
}

describe('contextualCommands (#474 Slice B)', () => {
  it('registers, orders, deduplicates, and unregisters route-scoped commands cleanly', () => {
    const srcA = Symbol('route-a');
    const srcB = Symbol('route-b');
    const execA = vi.fn();
    const execB = vi.fn();

    registerContextualCommands(srcA, [makeCommand('ctx-z', 20, execA), makeCommand('ctx-a', 10, execA)]);
    registerContextualCommands(srcB, [makeCommand('ctx-a', 5, execB), makeCommand('ctx-m', 15, execB)]);

    expect(getContextualCommandsSnapshot().map((c) => c.id)).toEqual(['ctx-a', 'ctx-m', 'ctx-z']);
    expect(executeContextualCommand('ctx-a')).toBe(true);
    expect(execA).toHaveBeenCalledTimes(1);
    expect(execB).not.toHaveBeenCalled();

    unregisterContextualCommands(srcA);
    expect(getContextualCommandsSnapshot().map((c) => c.id)).toEqual(['ctx-a', 'ctx-m']);
    expect(executeContextualCommand('ctx-z')).toBe(false);
  });

  it('automatically unregisters commands on component unmount and blocks stale execution', () => {
    const onRun = vi.fn();
    const commands: ContextualCommand[] = [
      {
        id: 'ctx-route-clear',
        title: 'Clear Filters',
        subtitle: 'Archive',
        aliases: ['clear'],
        icon: FilterX,
        order: 1,
        execute: onRun,
      },
    ];

    const Probe: React.FC = () => {
      useRegisterContextualCommands(commands);
      return null;
    };

    const { unmount } = render(<Probe />);
    expect(getContextualCommandsSnapshot().map((c) => c.id)).toEqual(['ctx-route-clear']);
    expect(executeContextualCommand('ctx-route-clear')).toBe(true);
    expect(onRun).toHaveBeenCalledTimes(1);

    unmount();
    expect(getContextualCommandsSnapshot()).toEqual([]);
    expect(executeContextualCommand('ctx-route-clear')).toBe(false);
    expect(onRun).toHaveBeenCalledTimes(1);
  });
});

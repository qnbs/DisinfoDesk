import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import i18n from '@/i18n/init';
import {
  useGeneratorRouteCommands,
  useSettingsRouteCommands,
  useVaultRouteCommands,
} from '@/hooks/useWorkspaceRouteCommands';
import {
  clearContextualCommandsForTest,
  executeContextualCommand,
  getContextualCommandsSnapshot,
} from '@/utils/contextualCommands';

afterEach(() => {
  cleanup();
  clearContextualCommandsForTest();
});

describe('useWorkspaceRouteCommands (#474 Slice C)', () => {
  it('registers offline specimen command on Generator and only exposes output actions when a result exists', async () => {
    await i18n.changeLanguage('en');
    const t = i18n.getFixedT('en');
    const onLoadSpecimen = vi.fn();
    const onCopy = vi.fn();
    const onExportTxt = vi.fn();
    const onSave = vi.fn();
    const onReset = vi.fn();

    const Probe: React.FC<{ hasResult: boolean; isFabricating?: boolean }> = ({
      hasResult,
      isFabricating = false,
    }) => {
      useGeneratorRouteCommands({
        t,
        hasResult,
        isFabricating,
        onLoadSpecimen,
        onCopy,
        onExportTxt,
        onSave,
        onReset,
      });
      return null;
    };

    const { rerender, unmount } = render(<Probe hasResult={false} />);
    expect(getContextualCommandsSnapshot().map((c) => c.id)).toEqual(['ctx-generator-specimen']);
    expect(executeContextualCommand('ctx-generator-specimen')).toBe(true);
    expect(onLoadSpecimen).toHaveBeenCalledTimes(1);

    rerender(<Probe hasResult={true} />);
    expect(getContextualCommandsSnapshot().map((c) => c.id)).toEqual([
      'ctx-generator-specimen',
      'ctx-generator-copy',
      'ctx-generator-export',
      'ctx-generator-save',
      'ctx-generator-reset',
    ]);
    expect(executeContextualCommand('ctx-generator-export')).toBe(true);
    expect(onExportTxt).toHaveBeenCalledTimes(1);

    unmount();
    expect(getContextualCommandsSnapshot()).toEqual([]);
  });

  it('registers all four Vault bank tabs plus refresh without duplicating global export or bypassing confirmations', async () => {
    await i18n.changeLanguage('en');
    const t = i18n.getFixedT('en');
    const onSelectTab = vi.fn();
    const onRefresh = vi.fn();

    const Probe: React.FC = () => {
      useVaultRouteCommands({
        t,
        activeTab: 'MEDIA',
        onSelectTab,
        onRefresh,
      });
      return null;
    };

    render(<Probe />);
    const snapshot = getContextualCommandsSnapshot();
    expect(snapshot.map((c) => c.id)).toEqual([
      'ctx-vault-analyses',
      'ctx-vault-media',
      'ctx-vault-chats',
      'ctx-vault-satires',
      'ctx-vault-refresh',
    ]);
    expect(snapshot.find((c) => c.id === 'ctx-vault-media')?.isCurrent).toBe(true);

    executeContextualCommand('ctx-vault-satires');
    executeContextualCommand('ctx-vault-refresh');
    expect(onSelectTab).toHaveBeenCalledWith('SATIRES');
    expect(onRefresh).toHaveBeenCalledTimes(1);
  });

  it('registers all five Settings section tabs, marks active section, and avoids colliding with global /export', async () => {
    await i18n.changeLanguage('en');
    const t = i18n.getFixedT('en');
    const onSelectTab = vi.fn();

    const Probe: React.FC = () => {
      useSettingsRouteCommands({
        t,
        activeTab: 'PRIVACY',
        onSelectTab,
      });
      return null;
    };

    render(<Probe />);
    const snapshot = getContextualCommandsSnapshot();
    expect(snapshot.map((c) => c.id)).toEqual([
      'ctx-settings-general',
      'ctx-settings-intelligence',
      'ctx-settings-interface',
      'ctx-settings-privacy',
      'ctx-settings-system',
    ]);
    const privacyCmd = snapshot.find((c) => c.id === 'ctx-settings-privacy');
    expect(privacyCmd?.isCurrent).toBe(true);
    expect(privacyCmd?.aliases).not.toContain('export');

    executeContextualCommand('ctx-settings-interface');
    expect(onSelectTab).toHaveBeenCalledWith('INTERFACE');
  });
});

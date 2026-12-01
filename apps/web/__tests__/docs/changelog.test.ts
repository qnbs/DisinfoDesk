import { describe, expect, it } from 'vitest';
import changelog from '../../../../CHANGELOG.md?raw';
import { version as packageVersion } from '../../../../package.json';

const GROUPS = ['Security', 'Added', 'Changed', 'Deprecated', 'Removed', 'Fixed', 'Known limitations'];
const headings = [...changelog.matchAll(/^## (.+)$/gm)].map(([, text]) => text);
const released = headings.filter((text) => /^\[\d/.test(text));
const versions = released.map((text) => text.slice(1, text.indexOf(']')));
const links = new Map([...changelog.matchAll(/^\[([^\]]+)\]: (\S+)$/gm)].map(([, name, url]) => [name, url]));
const unreleased = changelog.slice(changelog.indexOf('## [Unreleased]'), changelog.indexOf(`## ${headings[1]}`));

describe('CHANGELOG.md', () => {
  it('starts with Unreleased and names only released versions after it', () => {
    expect(headings[0]).toBe('[Unreleased]');
    expect(headings.slice(1, 1 + released.length)).toEqual(released);
    for (const text of released) expect(text).toMatch(/^\[\d+\.\d+\.\d+(-[0-9A-Za-z.]+)?\] - \d{4}-\d{2}-\d{2}$/);
  });

  it('lists every version once, newest first, with real dates', () => {
    const dates = released.map((text) => text.slice(-10));
    expect(new Set(versions).size).toBe(versions.length);
    expect(dates).toEqual([...dates].sort().reverse());
    for (const date of dates) expect(new Date(`${date}T00:00:00Z`).toISOString().slice(0, 10)).toBe(date);
  });

  it('uses the groups of Keep a Changelog', () => {
    const groups = [...changelog.matchAll(/^### (.+)$/gm)].map(([, text]) => text);
    expect(groups.filter((group) => !GROUPS.includes(group))).toEqual([]);
  });

  it('accounts for the version of the package: as a section, or as prepared', () => {
    expect(versions.includes(packageVersion) || unreleased.includes(`\`${packageVersion}\` was prepared`)).toBe(true);
  });

  it('defines every link it uses, and uses every link it defines', () => {
    const used = new Set([...changelog.matchAll(/\[(#\d+|Unreleased|\d+\.\d+\.\d+[^\]]*)\](?!:)/g)].map(([, name]) => name));
    expect([...used].sort()).toEqual([...links.keys()].sort());
    expect(links.get('Unreleased')).toContain(`/compare/v${versions[0]}...HEAD`);
    for (const url of links.values()) expect(url).toMatch(/^https:\/\/github\.com\/qnbs\/DisinfoDesk\//);
  });

  it('contains no e-mail address and no mention that would notify somebody', () => {
    // GitHub does not notify for mentions inside code.
    const prose = changelog.replace(/`[^`]*`/g, '');
    expect(prose).not.toMatch(/(?<![\w/])@[a-z0-9]/i);
    expect(changelog).not.toMatch(/\S+@\S+\.\w+/);
  });
});

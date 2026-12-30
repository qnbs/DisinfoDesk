/**
 * Single-owner audio focus coordinator across DisinfoDesk (#619, #620).
 * Ensures at most one audio feature (local narration, DebunkChat live audio, or local dictation)
 * is active at any moment, and stale leases can never release a newer owner.
 */

export type AudioOwnerKind = 'claim-narration' | 'debunk-live' | 'debunk-dictation' | (string & {});

export interface AudioLease {
  readonly id: number;
  readonly owner: AudioOwnerKind;
  readonly isActive: () => boolean;
  readonly release: () => void;
}

interface ActiveOwnerEntry {
  readonly id: number;
  readonly owner: AudioOwnerKind;
  readonly onRelease: () => void;
}

let nextLeaseId = 1;
let currentOwner: ActiveOwnerEntry | null = null;

function safeInvoke(fn: () => void): void {
  try {
    fn();
  } catch {
    // A failing cleanup callback must never block the new audio owner from taking control.
  }
}

/**
 * Claims exclusive audio ownership for `owner`, releasing any previous owner first.
 * Releasing the returned lease is idempotent and ignored once superseded.
 */
export function claimAudioOwner(owner: AudioOwnerKind, onRelease: () => void): AudioLease {
  const previous = currentOwner;
  const id = nextLeaseId++;
  currentOwner = { id, owner, onRelease };
  if (previous) {
    safeInvoke(previous.onRelease);
  }
  return {
    id,
    owner,
    isActive: () => currentOwner?.id === id,
    release: () => {
      if (currentOwner?.id === id) {
        currentOwner = null;
      }
    },
  };
}

/** Releases whichever audio owner is currently active (e.g. on route, language, or mode change). */
export function stopAllAudio(): void {
  const active = currentOwner;
  currentOwner = null;
  if (active) {
    safeInvoke(active.onRelease);
  }
}

/** Returns the active audio owner kind, or null when no audio feature owns focus. */
export function getActiveAudioOwner(): AudioOwnerKind | null {
  return currentOwner?.owner ?? null;
}

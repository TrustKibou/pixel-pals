import { create } from 'zustand';
import type { OfficeState, CharacterState } from '@pixel-pals/shared';

interface OfficeStore {
  tick: number;
  characters: Record<string, CharacterState>;
  setSnapshot: (state: OfficeState) => void;
  applyUpdate: (changed: Record<string, CharacterState>) => void;
}

export const useOfficeStore = create<OfficeStore>((set) => ({
  tick: 0,
  characters: {},

  setSnapshot: (state) => set({
    tick: state.tick,
    characters: { ...state.characters },
  }),

  applyUpdate: (changed) => set((prev) => ({
    characters: { ...prev.characters, ...changed },
  })),
}));

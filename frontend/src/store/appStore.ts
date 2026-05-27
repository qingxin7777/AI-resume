import { create } from "zustand";
import type { MatchResultWithExp } from "@/lib/types";

interface AppStore {
  currentJobId: string | null;
  matchResults: MatchResultWithExp[];
  selectedExperienceIds: string[];

  setCurrentJob: (id: string | null) => void;
  setMatchResults: (results: MatchResultWithExp[]) => void;
  toggleExperienceSelection: (id: string) => void;
  selectAllExperiences: (ids: string[]) => void;
  clearSelection: () => void;
}

export const useAppStore = create<AppStore>((set) => ({
  currentJobId: null,
  matchResults: [],
  selectedExperienceIds: [],

  setCurrentJob: (id) => set({ currentJobId: id, selectedExperienceIds: [] }),
  setMatchResults: (results) => set({ matchResults: results }),
  toggleExperienceSelection: (id) =>
    set((state) => ({
      selectedExperienceIds: state.selectedExperienceIds.includes(id)
        ? state.selectedExperienceIds.filter((eid) => eid !== id)
        : [...state.selectedExperienceIds, id],
    })),
  selectAllExperiences: (ids) => set({ selectedExperienceIds: ids }),
  clearSelection: () => set({ selectedExperienceIds: [] }),
}));

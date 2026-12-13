// Mutable app state shared by every module (current plan, drill, tool, selection, run mode...).

// ES module imports are read-only, so values that change live here as G.name.
export const G = {};

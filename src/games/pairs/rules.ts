export const symbols = [
  "Daisy",
  "Leaf",
  "Sun",
  "Raindrop",
  "Cherries",
  "Sprout",
] as const;
export type SymbolName = (typeof symbols)[number];
export type PairsState = {
  deck: SymbolName[];
  open: number[];
  matched: number[];
  moves: number;
};
export function newPairs(random = Math.random): PairsState {
  const deck = [...symbols, ...symbols];
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.min(i, Math.floor(random() * (i + 1)));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return { deck, open: [], matched: [], moves: 0 };
}
export function flipCard(state: PairsState, index: number): PairsState {
  if (
    index < 0 ||
    index >= state.deck.length ||
    state.open.length === 2 ||
    state.open.includes(index) ||
    state.matched.includes(index)
  )
    return state;
  if (!state.open.length) return { ...state, open: [index] };
  const first = state.open[0],
    match = state.deck[first] === state.deck[index];
  return {
    ...state,
    open: match ? [] : [first, index],
    matched: match ? [...state.matched, first, index] : state.matched,
    moves: state.moves + 1,
  };
}
export const closeTurn = (state: PairsState): PairsState => ({
  ...state,
  open: [],
});

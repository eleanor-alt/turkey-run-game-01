// Gobble Run — a tiny seeded random number generator.
// One job: deterministic randomness, so a screenshot seed always replays
// the same farm and the same chase.

export function makeRng(seed) {
  let state = (seed >>> 0) || 1;
  return {
    next() {
      // xorshift32
      state ^= state << 13;
      state ^= state >>> 17;
      state ^= state << 5;
      state >>>= 0;
      return state / 4294967296;
    },
    range(min, max) {
      return min + this.next() * (max - min);
    },
    int(min, max) {
      return Math.floor(this.range(min, max + 1));
    },
    pick(list) {
      return list[Math.floor(this.next() * list.length)];
    },
  };
}

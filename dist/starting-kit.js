"use strict";

// What a fresh run puts in the bag, Restart included. This is only the grant:
// the items themselves are defined in items.js. To turn one into a quest reward,
// delete it here and drop it in the world instead (helpers.drop in an
// encounter, as Kerum does with the cigarette).
const StartingKit = (() => {
  const items={};
  // Sets the counts, so calling it twice never stacks a second key.
  const grant=bag=>Object.assign(bag,items);
  return {items,grant};
})();

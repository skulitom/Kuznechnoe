// Check height too, so something landing upstairs leaves the street below quiet.
export const inRange = (animal, event) =>
  Math.hypot(animal.x - event.x, animal.y - event.y, animal.z - event.z) <= event.radius

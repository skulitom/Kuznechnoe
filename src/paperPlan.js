// Loose, personal sheets use the regular hand and quick keys, but never
// enter the pool of shared drops. New sheets need their own artwork.
export const paperIds = ['fax']
export const isPaper = id => paperIds.includes(id)

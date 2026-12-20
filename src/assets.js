// A standalone, offline copy can supply object URLs for the same public assets.
export const asset = (path) => window.bundledAssets?.[path] || './' + path
export const photoURL = (id) => asset('photos/' + id + '.jpg')

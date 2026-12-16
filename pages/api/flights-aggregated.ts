// Compatibility endpoint: reuse the Pages API handler until additional providers are integrated.
// The page config must be written here literally (Next.js reads it from each route file).
export const config = { maxDuration: 60 }
export { default } from './flights'

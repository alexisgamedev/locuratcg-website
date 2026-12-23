// Deletes the 8 sample raffles that older versions of the app loaded into new databases.
// Keeps any sample that was renamed, rescheduled, or has members entered, since it may be in real use.
//   npm run remove-samples            -> show what would be deleted
//   npm run remove-samples -- --yes   -> delete it
import { db } from './db.mjs'

// id suffix -> original names (English, then Spanish)
const PREFIX = '6af218d157a57bb5b8a8a2'
const SAMPLES = {
  f2: ['Charizard ex — Special Illustration Rare · PSA 10'],
  f3: ['Monkey D. Luffy — Manga Rare · PSA 10'],
  f4: ['151 Elite Trainer Box + Booster Bundle — sealed', '151 Elite Trainer Box + Booster Bundle — sellado'],
  f5: ['Romance Dawn Booster Box — sealed, 1st print', 'Romance Dawn Booster Box — sellada, 1.ª edición'],
  f6: ['Vintage holo lot — 6 cards, graded range 8–10', 'Lote holo vintage — 6 cartas, gradeadas entre 8 y 10'],
  f7: ['151 Ultra-Premium Collection — sealed', '151 Ultra-Premium Collection — sellada'],
  f8: ['Romance Dawn Booster Box — sealed', 'Romance Dawn Booster Box — sellada'],
  f9: ['One Piece Manga Rare · PSA 10'],
}
const LAST_SAMPLE_DRAW = '2026-11-25T19:00:00'

const confirmed = process.argv.includes('--yes')

db.transaction(() => {
  let found = 0
  let removable = 0
  for (const [suffix, names] of Object.entries(SAMPLES)) {
    const id = PREFIX + suffix
    const raffle = db.prepare('SELECT prize_name, draws_at FROM raffles WHERE id = ?').get(id)
    if (!raffle) continue
    found++
    const { n } = db.prepare('SELECT COUNT(*) AS n FROM entries WHERE raffle_id = ?').get(id)
    const reason = !names.includes(raffle.prize_name)
      ? 'renamed'
      : (raffle.draws_at ?? '').slice(0, 19) > LAST_SAMPLE_DRAW
        ? 'rescheduled'
        : n > 0
          ? `${n} member(s) entered`
          : null
    if (reason) {
      console.log(`keep    ${raffle.prize_name} (${reason})`)
      continue
    }
    removable++
    if (confirmed) db.prepare('DELETE FROM raffles WHERE id = ?').run(id)
    console.log(`${confirmed ? 'deleted' : 'delete '} ${raffle.prize_name}`)
  }
  if (found === 0) console.log('No sample raffles in this database.')
  else if (removable > 0 && !confirmed) console.log('\nNothing deleted yet. Run "npm run remove-samples -- --yes" to delete them.')
})()

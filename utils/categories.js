/**
 * The fixed set of categories books are browsed by, and the rules that place a
 * book in them from whatever its genre and tag fields say.
 *
 * Those fields are free text and differ by where a book came from ("SciFi",
 * "Sci-Fi, Military", "Science Fiction & Fantasy:Science Fiction:Adventure"), so
 * they are read as evidence rather than shown as they are. A book can be in
 * several categories. One with nothing to go on is in UNSORTED, never dropped.
 */

export const UNSORTED = 'unsorted'

const topic = (id, name, match) => ({ id, name, match })

/** `color` is a key colour for the tile. `match` is tested on one label at a time, after `clean`. */
export const CATEGORIES = [
  {
    id: 'sci-fi-fantasy',
    name: 'Science fiction & fantasy',
    color: [74, 88, 168],
    match: /science fiction|sci ?fi|\bsf\b|fantas[yi]|ciencia ficcion|speculative|warhammer|horus heresy|kaiju|interplanetary|cultivation|xianxia|wuxia|arthurian|steampunk|vampires?\b|\bdungeon/,
    topics: [
      topic('science-fiction', 'Science fiction', /science fiction(?! & fantasy)|sci ?fi(?! & fantasy)|\bsf\b|ciencia ficcion|interplanetary/),
      topic('fantasy', 'Fantasy', /(?<!(science fiction|sci ?fi) & )fantas[yi]|dragons|sword & sorcery|fairy tales|gaslamp/),
      topic('space-opera', 'Space opera', /space opera|space explor|deep space|^space$|weltraum/),
      topic('military-sci-fi', 'Military', /military (sf|sci ?fi|science fiction)|space warfare|warhammer|horus heresy/),
      topic('post-apocalyptic', 'Post-apocalyptic', /post ?apocal|apocalyptic|\bzombie/),
      topic('first-contact', 'Aliens & first contact', /first contact|\baliens?\b|premier contact/),
      topic('time-travel', 'Time travel', /time travel/),
      topic('hard-sci-fi', 'Hard sci-fi', /\bhard (sf|sci ?fi|science fiction)|ciencia ficcion dura/),
      topic('dystopian', 'Dystopian', /dystop/),
      topic('alternate-history', 'Alternate history', /alternat(e|ive) histor/),
      topic('epic-fantasy', 'Epic fantasy', /epic fantasy|dragons|sword & sorcery/),
      topic('urban-fantasy', 'Urban & paranormal', /urban fantasy|vampires?\b|paranormal|supernatural|occult/),
      topic('litrpg', 'LitRPG', /lit ?rpg|game ?lit|progression fantasy|cultivation|xianxia|wuxia|\bdungeon/),
      topic('cyberpunk', 'Cyberpunk', /cyberpunk/),
      topic('superhero', 'Superheroes', /super ?hero/)
    ]
  },
  {
    id: 'mystery-thriller',
    name: 'Mystery & thriller',
    color: [122, 70, 150],
    match: /mystery|thriller|suspense|detective|(?<!true )\bcrime\b|sleuth|hard boiled|police procedural|private investigator|espionage(?! & intelligence)|noir/,
    topics: [
      topic('mystery', 'Mystery', /mystery(?!,? thriller)|detective|crime fiction/),
      topic('thriller', 'Thriller', /(?<!mystery )thriller|suspense/),
      topic('techno-thriller', 'Techno-thriller', /techno ?thriller/)
    ]
  },
  { id: 'horror', name: 'Horror', color: [148, 52, 60], match: /horror|\bzombie|\bghosts?\b/ },
  {
    id: 'romance',
    name: 'Romance',
    color: [168, 62, 110],
    match: /romance|erotic|harem/,
    topics: [topic('erotica', 'Erotica', /erotic/)]
  },
  {
    id: 'fiction',
    name: 'Literature & fiction',
    color: [158, 84, 48],
    match: /literature(?! & fiction)|literary|literatur|classics?\b|historical fiction|anthologies|short stories|genre fiction|westerns?\b|contemporary|drama|poetry|audio theatre/,
    topics: [
      topic('historical-fiction', 'Historical fiction', /historical fiction/),
      topic('classics', 'Classics', /classic/),
      topic('short-stories', 'Short stories', /short stories|anthologies/),
      topic('action-adventure', 'Action & adventure', /^$/)
    ]
  },
  { id: 'comedy', name: 'Comedy & humour', color: [92, 128, 44], match: /comedy|humou?r|satire/ },
  {
    id: 'history',
    name: 'History',
    color: [128, 108, 44],
    match: /(?<!alternate |alternative )\bhistor(y|ia|ies)\b(?! political)|world war|\bancient\b|middle ages|crusade|\brome\b|\bd ?day\b|codebreaking|military intelligence|20th century$/,
    topics: [
      topic('military-history', 'Military & war', /military history|world war|\bd ?day\b|military intelligence|codebreaking|crusade/),
      topic('ancient', 'Ancient & medieval', /\bancient\b|\brome\b|middle ages|crusade/),
      topic('biographical', 'Lives', /historical biograph/)
    ]
  },
  { id: 'biography', name: 'Biography & memoir', color: [54, 116, 82], match: /biograph|memoir/ },
  {
    id: 'politics-society',
    name: 'Politics & society',
    color: [96, 82, 156],
    match: /politic|social science|sociolog|\bsociety\b|geopolitic|china studies|conservatism|racism|ideolog|anthropolog|antropolog|true crime|popular culture|ciencias sociales/,
    topics: [topic('politics', 'Politics', /political|politics(?! & social)|conservatism|ideolog/), topic('true-crime', 'True crime', /true crime/)]
  },
  {
    id: 'philosophy-religion',
    name: 'Philosophy & religion',
    color: [84, 100, 128],
    match: /philosoph|filosof|nietzsche|religio|spiritual|espiritual|bible|christian|cristian|buddhis|islam|theolog/,
    topics: [topic('philosophy', 'Philosophy', /philosoph|filosof|nietzsche/), topic('religion', 'Religion & spirituality', /religio|spiritual|espiritual|bible|christian|cristian|buddhis|islam|theolog/)]
  },
  {
    id: 'business-money',
    name: 'Business & money',
    color: [34, 114, 128],
    match: /business|econom|\bmoney\b|finance|careers?|management|marketing|negocios|entrepreneur|investing/
  },
  {
    id: 'science-technology',
    name: 'Science & technology',
    color: [40, 104, 150],
    match: /(?<!political |social |library )\bscience\b(?! fiction)|\bciencia\b(?! ficcion)|physics|chemistry|geology|biology|evolution|astronom|mathemat|engineering|ingenieria(?! genetica)|technology|computer|neuroscience|\bnature\b/
  },
  {
    id: 'health-growth',
    name: 'Health & personal growth',
    color: [60, 120, 104],
    match: /health|wellness|self ?(help|improvement|esteem)|personal (development|success)|psycholog|psicolog|parenting|relationships|cognitive behav|mental|fitness|\bsuccess\b/
  },
  { id: 'teen', name: 'Teen & young adult', color: [150, 74, 128], match: /young adult|\bya\b|\bteen/ },
  { id: 'children', name: "Children's", color: [170, 96, 52], match: /children|juvenile|\bkids\b|middle grade/ },
  { id: 'learning', name: 'Courses & lectures', color: [112, 92, 72], match: /great courses|lecture|education|\bcourses?\b|language learning|reference/ },
  { id: 'arts', name: 'Arts & entertainment', color: [134, 80, 92], match: /\barts?\b|architecture|\bmusic\b|\bfilm\b|\bmovie|entertainment|performing|photograph/ },
  { id: 'travel-sport', name: 'Travel, sport & outdoors', color: [70, 112, 62], match: /(?<!time )\btravel|tourism|\bsports?\b|outdoors|\bgarden|cook|\bfood\b/ }
]

const byId = new Map(CATEGORIES.map((category) => [category.id, category]))

export const getCategory = (id) => byId.get(id) || null

/** One label, folded so spelling, accents and punctuation stop mattering. */
function clean(label) {
  return label
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\band\b/g, '&')
    .replace(/[-–—_.]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/** "Mystery, Thriller & Suspense" and "SF & Fantasy:SF:Military" are lists written as one label. */
const labelsOf = (values) => [...new Set((values || []).flatMap((value) => String(value || '').split(/[,;:/>|{}()]+/)).map(clean).filter(Boolean))]

/**
 * Labels that only say something next to the others: "Military" is space
 * marines on one book and the Somme on the next.
 */
const IN_CONTEXT = [
  { match: /^(military|militar|war|wars & conflicts|individual wars|guerras y conflictos|campaigns & battles)$/, sciFi: 'military-sci-fi', otherwise: 'history/military-history' },
  { match: /^(epic|epopeyas)$/, sciFi: 'epic-fantasy', otherwise: 'sci-fi-fantasy/epic-fantasy' },
  { match: /^(urban|paranormal & urban)$/, sciFi: 'urban-fantasy', otherwise: 'sci-fi-fantasy/urban-fantasy' },
  { match: /^hard$/, sciFi: 'hard-sci-fi' },
  { match: /^((action|accion)( [&y] (adventure|aventura))?|adventure|aventura|aventure)$/, otherwise: 'fiction/action-adventure' }
]

/** Words that give a subject away in a title or description, for books whose genre says nothing. */
const CLUES = [
  ['sci-fi-fantasy', /\b(sci-?fi|science[- ]fiction|space opera|starships?|spaceships?|galax(?:y|ies)|interstellar|aliens?|androids?|cyborgs?|litrpg|gamelit|wizards?|sorcer(?:er|y|ess)|mages?|dragons?|elves|elven|vampires?|werewol(?:f|ves)|necromancers?|demons?|dungeons?|magical?|space marines?|warhammer|horus heresy|primarchs?|terraform\w*|warp drive|post-apocalyptic|dystopian?)\b/gi],
  ['history', /\b(world war|history of|historian|\d{2}th[- ]century|cold war|civil war|third reich|soviet|nazi|medieval|ancient (?:rome|greece|egypt))\b/gi],
  ['politics-society', /\b(politic(?:s|al)|geopolitic\w*|democracy|liberalism|conservati(?:ve|sm)|ideolog\w+|capitalism|foreign policy|sociolog\w+)\b/gi],
  ['mystery-thriller', /\b(thriller|detective|serial killer|murder|cia|fbi|homicide|conspiracy)\b/gi],
  ['philosophy-religion', /\b(philosoph\w+|theolog\w+|christianity|stoic\w*|existential\w*|metaphysic\w*)\b/gi],
  ['business-money', /\b(economics?|economists?|entrepreneurs?|investors?|wall street)\b/gi],
  ['science-technology', /\b(physicists?|physics|biolog\w+|neuroscien\w+|evolutionary|mathematic\w+)\b/gi],
  ['health-growth', /\b(self-help|mental health|anxiety|habits|psycholog(?:y|ist)|well-?being|therapy)\b/gi]
]

/**
 * The subject a book's own words point to, or null. Starships are rarely in a
 * book about anything else, so one such word is enough; the rest need two, and
 * more than any other subject has.
 */
export function clueIn({ title, subtitle, description, authorName, seriesName } = {}) {
  const text = [title, subtitle, authorName, seriesName, description].filter(Boolean).join(' ')
  const found = CLUES.map(([id, words]) => ({ id, count: new Set((text.match(words) || []).map((word) => word.toLowerCase())).size })).sort((a, b) => b.count - a.count)
  const [first, second] = found
  if (first.count <= second.count) return null
  return first.count >= (first.id === 'sci-fi-fantasy' ? 1 : 2) ? first.id : null
}

const authorOf = ({ item }) => (item.media?.metadata?.authorName || '').split(',')[0].toLowerCase().replace(/[^\p{L}]/gu, '')

/**
 * Finds a place for the unsorted: by the book's own words, else with the rest
 * of its author's books when at least two are sorted and most of them agree.
 * @param {{ item: object, categories: string[], clue: string | null }[]} entries
 */
export function placeUnsorted(entries) {
  const authors = new Map()
  for (const entry of entries) {
    const author = authorOf(entry)
    if (!author || entry.categories[0] === UNSORTED) continue
    if (!authors.has(author)) authors.set(author, { books: 0, counts: new Map() })
    const known = authors.get(author)
    known.books++
    for (const id of entry.categories) if (!id.includes('/')) known.counts.set(id, (known.counts.get(id) || 0) + 1)
  }
  return entries.map((entry) => {
    if (entry.categories[0] !== UNSORTED) return entry
    if (entry.clue) return { ...entry, categories: [entry.clue] }
    const known = authors.get(authorOf(entry))
    if (!known || known.books < 2) return entry
    const usual = [...known.counts].filter(([, count]) => count / known.books >= 0.75).map(([id]) => id)
    return usual.length ? { ...entry, categories: usual } : entry
  })
}

/** Every category id, and "category/topic" id, that a book belongs to. */
export function categoriesOf({ genres, tags } = {}) {
  const found = new Set()
  const labels = labelsOf([...(genres || []), ...(tags || [])])

  for (const label of labels) {
    for (const { id, match, topics = [] } of CATEGORIES) {
      const topicIds = topics.filter((entry) => entry.match.test(label)).map((entry) => `${id}/${entry.id}`)
      if (!topicIds.length && !match.test(label)) continue
      found.add(id)
      topicIds.forEach((topicId) => found.add(topicId))
    }
  }

  const isSciFi = found.has('sci-fi-fantasy')
  for (const { match, sciFi, otherwise } of IN_CONTEXT) {
    if (!labels.some((label) => match.test(label))) continue
    const place = isSciFi ? sciFi && `sci-fi-fantasy/${sciFi}` : otherwise
    if (!place) continue
    found.add(place.split('/')[0])
    found.add(place)
  }

  // Too broad to add anything to a book that has a better label.
  if (!found.size && labels.some((label) => /^(fiction|general fiction|literature & fiction|literatura y ficcion|literatur & belletristik)$/.test(label))) found.add('fiction')
  if (!found.size) found.add(UNSORTED)
  return [...found]
}

/**
 * Categories with books in them, fullest first and UNSORTED last. Each gets up
 * to `coverCount` books to picture it, not reusing one another's.
 * @param {{ item: object, categories: string[] }[]} entries
 */
export function summarize(entries, coverCount = 2) {
  const books = new Map()
  for (const { item, categories } of entries) {
    for (const id of categories) {
      if (id.includes('/')) continue
      if (!books.has(id)) books.set(id, [])
      books.get(id).push(item)
    }
  }
  const pictured = new Set()
  return [...books]
    .sort(([a, x], [b, y]) => (a === UNSORTED) - (b === UNSORTED) || y.length - x.length)
    .map(([id, items]) => {
      const covers = []
      for (const item of items) {
        if (covers.length === coverCount) break
        if (!item.media?.coverPath || pictured.has(item.id)) continue
        pictured.add(item.id)
        covers.push(item)
      }
      return { id, count: items.length, covers }
    })
}

/** The topics of a category that are worth a button: those that narrow it, fullest first. */
export function topicsIn(entries, categoryId, least = 2) {
  const total = entries.filter((entry) => entry.categories.includes(categoryId)).length
  return (getCategory(categoryId)?.topics || [])
    .map(({ id, name }) => ({ id, name, count: entries.filter((entry) => entry.categories.includes(`${categoryId}/${id}`)).length }))
    .filter(({ count }) => count >= least && count < total)
    .sort((a, b) => b.count - a.count)
}

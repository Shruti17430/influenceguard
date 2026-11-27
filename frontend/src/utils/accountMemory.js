// Remembers account details by username (in this browser) so other pages can auto-fill.
const KEY = 'ig_account_memory'

const clean = (username = '') => String(username).trim().replace(/^@/, '').toLowerCase()

const readAll = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || {}
  } catch {
    return {}
  }
}

const writeAll = (all) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(all))
  } catch (err) {
    console.error('Local storage error', err)
  }
}

// Save (or update) what we know about this account.
export function saveAccount(username, patch) {
  const name = clean(username)
  if (!name) return
  const all = readAll()
  all[name] = { ...(all[name] || {}), ...patch, updated_at: Date.now() }
  writeAll(all)
}

// Returns the saved details for this username, or null if we have nothing.
export function getAccount(username) {
  const name = clean(username)
  if (!name) return null
  return readAll()[name] || null
}

export function botFieldsFor(username) {
  const a = getAccount(username)
  if (!a) return null
  const name = clean(username)
  const followers = Number(a.followers_count)
  const friends = Number(a.friends_count)
  return {
    has_custom_cover_image: a.has_custom_cover_image ?? 1,
    description_length: a.description_length ?? 0,
    favourites_count: a.favourites_count ?? 0,
    followers_count: a.followers_count ?? 0,
    friends_count: a.friends_count ?? 0,
    followers_to_friends_ratio: friends > 0 ? Number((followers / friends).toFixed(4)) : 0,
    has_location: a.has_location ?? 1,
    username_digit_count: (name.match(/\d/g) || []).length,
    username_length: name.length,
    statuses_count: a.statuses_count ?? 0,
    is_verified: a.is_verified ?? 0,
    account_age_days: a.account_age_days ?? 0,
  }
}

export function engagementFieldsFor(username) {
  const a = getAccount(username)
  if (!a) return null
  return {
    followers_count: a.followers_count ?? 0,
    following_count: a.friends_count ?? 0,
    likes_count: a.likes_count ?? 0,
    comments_count: a.comments_count ?? 0,
  }
}

export function networkFor(username) {
  const a = getAccount(username)
  return a?.connections || null
}
const COMMON = ['gmail.com', 'yahoo.com', 'outlook.com', 'hotmail.com', 'icloud.com', 'rediffmail.com', 'protonmail.com']
const REAL_NEAR = ['mail.com', 'email.com'] // asli domains jo gmail.com ke kareeb hain

const dist = (a, b) => {
  const m = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)])
  for (let j = 1; j <= b.length; j++) m[0][j] = j
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      m[i][j] = Math.min(m[i - 1][j] + 1, m[i][j - 1] + 1, m[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
  return m[a.length][b.length]
}

// Returns '' if fine, else an error message.
export function checkEmail(email) {
  const e = email.trim().toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/.test(e)) return 'Enter a valid email address.'
  const domain = e.split('@')[1]
  if (!COMMON.includes(domain) && !REAL_NEAR.includes(domain)) {
    const near = COMMON.find((d) => dist(domain, d) <= 2)
    if (near) return `Did you mean @${near}?`
  }
  return ''
}
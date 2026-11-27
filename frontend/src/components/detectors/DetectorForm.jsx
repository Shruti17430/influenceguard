
import { useState, useEffect } from 'react'
import MethodTag from '../common/MethodTag'
import ResultView from '../common/ResultView'

// Helper to get saved account data
const getSavedAccount = (username) => {
  try {
    const savedData = JSON.parse(localStorage.getItem('accountsData') || '{}')

    const normalized = String(username)
      .trim()
      .replace(/^@/, '')
      .toLowerCase()

    const matchedKey = Object.keys(savedData).find(
      (key) =>
        String(key).trim().replace(/^@/, '').toLowerCase() === normalized
    )

    return matchedKey ? savedData[matchedKey] : null
  } catch {
    return null
  }
}

export default function DetectorForm({
  title,
  subtitle,
  method,
  fields = [],
  initial = {},
  call,
  onResult,
  submitLabel = 'Run Detection',
  note,
}) {
  const [values, setValues] = useState(() => ({ ...initial }))
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const isBotForm = fields.some(
    (f) => f.name === 'has_custom_cover_image'
  )

  const isEngagementForm = fields.some(
    (f) => f.name === 'likes_count'
  )

  const hasAutofill = isBotForm || isEngagementForm

  // Username autofill: only for Bot and Engagement forms
  useEffect(() => {
    if (!hasAutofill) return

    const username = String(values?.username || '')
      .trim()
      .replace(/^@/, '')

    const resetFields = Object.fromEntries(
      fields.map((f) => [
        f.name,
        f.type === 'select'
          ? (f.options?.[0]?.value ?? '')
          : '',
      ])
    )

    if (!username) {
      setValues((prev) => ({
        ...prev,
        ...resetFields,
        username: '',
        ...(isBotForm
          ? {
              username_length: 0,
              username_digit_count: 0,
            }
          : {}),
      }))
      return
    }

    const saved = getSavedAccount(username)

    if (!saved) {
      setValues((prev) => ({
        ...prev,
        ...resetFields,
        username: prev.username,
        ...(isBotForm
          ? {
              username_length: username.length,
              username_digit_count: (username.match(/\d/g) || []).length,
            }
          : {}),
      }))
      return
    }

    // Bot Detection autofill
    if (isBotForm) {
      setValues((prev) => ({
        ...prev,
        followers_count: saved.followers ?? '',
        friends_count: saved.following ?? '',
        statuses_count: saved.posts ?? '',
        account_age_days: saved.age_days ?? '',
        favourites_count: saved.favourites ?? '',
        description_length: saved.bio_length ?? '',
        has_custom_cover_image: saved.has_cover ?? 0,
        has_location: saved.has_location ?? 0,
        is_verified: saved.verified ?? 0,
        username_length: username.length,
        username_digit_count: (username.match(/\d/g) || []).length,
      }))
    }

    // Fake Engagement autofill
    if (isEngagementForm) {
      setValues((prev) => ({
        ...prev,
        followers_count: saved.followers ?? '',
        following_count: saved.following ?? '',
        likes_count: saved.avg_likes ?? '',
        comments_count: saved.avg_comments ?? '',
      }))
    }
  }, [values?.username, hasAutofill, isBotForm, isEngagementForm])

  const set = (name, value) => {
    setValues((prev) => ({
      ...prev,
      [name]: value,
    }))
  }

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setResult(null)

    const payload = {}

    for (const f of fields) {
      if (f.type === 'computed') {
        payload[f.name] = f.compute(values)
        continue
      }

      if (isBotForm && f.name === 'username_length') {
        payload[f.name] = String(values.username || '')
          .trim()
          .replace(/^@/, '').length
        continue
      }

      if (isBotForm && f.name === 'username_digit_count') {
        const username = String(values.username || '')
          .trim()
          .replace(/^@/, '')

        payload[f.name] = (username.match(/\d/g) || []).length
        continue
      }

      const value = values[f.name]

      if (f.type === 'number') {
        if (
          value === '' ||
          value === null ||
          value === undefined ||
          Number.isNaN(Number(value))
        ) {
          return setError(`${f.label}: enter a valid number`)
        }

        payload[f.name] = Number(value)
      } else if (f.type === 'textarea') {
        const text = String(value ?? '').trim()

        if (!text) {
          return setError(`${f.label} is required`)
        }

        payload[f.name] = text
      } else {
        payload[f.name] = value
      }
    }

    // Username is only for autofill, not sent to detection API
    delete payload.username

    console.log('[DetectorForm] Submitting payload:', payload)

    setLoading(true)

    try {
      const data = await call(payload)

      setResult(data)
      onResult?.(data, payload)
    } catch (err) {
      setResult(null)
      setError(err.message || 'Something went wrong.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <form className="panel detector" onSubmit={submit}>
      <div className="panel-heading">
        <div>
          <h3>{title}</h3>
          {subtitle && <p>{subtitle}</p>}
        </div>

        {method && <MethodTag type={method} />}
      </div>

      {note && <div className="info-line">{note}</div>}

      {/* Show username autofill only for supported forms */}
      {hasAutofill && (
        <div className="form-grid">
          <label className="fld full" style={{ marginBottom: '10px' }}>
            <span>Auto-fill from Username</span>

            <input
              type="text"
              placeholder="Type username to auto-fill (e.g. @tech_world_24)"
              value={values?.username || ''}
              onChange={(e) => set('username', e.target.value)}
            />

            <small>
              Fill this to automatically load saved details.
            </small>
          </label>
        </div>
      )}

      <div className="form-grid">
        {fields.map((f) => (
          <label
            key={f.name}
            className={`fld ${f.type === 'textarea' ? 'full' : ''}`}
          >
            <span>{f.label}</span>

            {f.type === 'select' ? (
              <select
                value={String(values[f.name] ?? '')}
                onChange={(e) => {
                  const selected = f.options.find(
                    (o) => String(o.value) === e.target.value
                  )

                  set(f.name, selected?.value ?? '')
                }}
              >
                {f.options.map((o) => (
                  <option
                    key={String(o.value)}
                    value={String(o.value)}
                  >
                    {o.label}
                  </option>
                ))}
              </select>
            ) : f.type === 'textarea' ? (
              <textarea
                rows={4}
                value={values[f.name] ?? ''}
                onChange={(e) => set(f.name, e.target.value)}
                placeholder={f.placeholder}
              />
            ) : f.type === 'computed' ? (
              <input
                value={
                  Number.isFinite(f.compute(values))
                    ? f.compute(values)
                    : ''
                }
                disabled
              />
            ) : (
              <input
                type="number"
                min={f.min ?? 0}
                max={f.max}
                step={f.step ?? 'any'}
                value={values[f.name] ?? ''}
                onChange={(e) => set(f.name, e.target.value)}
                readOnly={
                  isBotForm &&
                  ['username_length', 'username_digit_count'].includes(f.name)
                }
              />
            )}

            {f.help && <small>{f.help}</small>}
          </label>
        ))}
      </div>

      {error && <div className="form-error">{error}</div>}

      <button
        type="submit"
        className="primary-btn"
        disabled={loading}
      >
        {loading ? 'Analyzing...' : submitLabel}
      </button>

      {result && <ResultView data={result} method={method} />}
    </form>
  )
}




// import { useState, useEffect } from 'react'
// import MethodTag from '../common/MethodTag'
// import ResultView from '../common/ResultView'

// // Helper to get saved account data
// const getSavedAccount = (username) => {
//   try {
//     const savedData = JSON.parse(localStorage.getItem('accountsData') || '{}')

//     const normalized = String(username)
//       .trim()
//       .replace(/^@/, '')
//       .toLowerCase()

//     const matchedKey = Object.keys(savedData).find(
//       (key) =>
//         String(key).trim().replace(/^@/, '').toLowerCase() === normalized
//     )

//     return matchedKey ? savedData[matchedKey] : null
//   } catch {
//     return null
//   }
// }

// export default function DetectorForm({
//   title,
//   subtitle,
//   method,
//   fields,
//   initial,
//   call,
//   onResult,
//   submitLabel = 'Run Detection',
//   note
// }) {
//   const [values, setValues] = useState(() => ({ ...initial }))
//   const [result, setResult] = useState(null)
//   const [error, setError] = useState('')
//   const [loading, setLoading] = useState(false)

//   const isBotForm = fields.some(f => f.name === 'has_custom_cover_image')
//   const isEngagementForm = fields.some(f => f.name === 'likes_count')

//   // Auto-fill and username calculations
//   useEffect(() => {
//     const username = String(values?.username || '')
//       .trim()
//       .replace(/^@/, '')

//     if (isBotForm) {
//       setValues(prev => ({
//         ...prev,
//         username_length: username.length,
//         username_digit_count: (username.match(/\d/g) || []).length,
//       }))
//     }

//     // Username empty: keep fields blank
//     if (!username) {
//       setValues(prev => ({
//         ...prev,
//         ...Object.fromEntries(
//           fields.map(f => [
//             f.name,
//             f.type === 'select'
//               ? (f.options?.[0]?.value ?? '')
//               : ''
//           ])
//         ),
//         username: '',
//         ...(isBotForm
//           ? {
//               username_length: 0,
//               username_digit_count: 0,
//             }
//           : {}),
//       }))
//       return
//     }

//     const saved = getSavedAccount(username)

//     // Unknown username: clear previous account values
//     if (!saved) {
//       setValues(prev => ({
//         ...prev,
//         ...Object.fromEntries(
//           fields.map(f => [
//             f.name,
//             f.type === 'select'
//               ? (f.options?.[0]?.value ?? '')
//               : ''
//           ])
//         ),
//         username: values.username,
//         ...(isBotForm
//           ? {
//               username_length: username.length,
//               username_digit_count: (username.match(/\d/g) || []).length,
//             }
//           : {}),
//       }))
//       return
//     }

//     // Bot Detection autofill
//     if (isBotForm) {
//       setValues(prev => ({
//         ...prev,
//         followers_count: saved.followers ?? '',
//         friends_count: saved.following ?? '',
//         statuses_count: saved.posts ?? '',
//         account_age_days: saved.age_days ?? '',
//         favourites_count: saved.favourites ?? '',
//         description_length: saved.bio_length ?? '',
//         has_custom_cover_image: saved.has_cover ?? 0,
//         has_location: saved.has_location ?? 0,
//         is_verified: saved.verified ?? 0,
//       }))
//     }

//     // Fake Engagement autofill
//     if (isEngagementForm) {
//       setValues(prev => ({
//         ...prev,
//         followers_count: saved.followers ?? '',
//         following_count: saved.following ?? '',
//         likes_count: saved.avg_likes ?? '',
//         comments_count: saved.avg_comments ?? '',
//       }))
//     }
//   }, [values?.username, isBotForm, isEngagementForm])

//   const set = (name, v) => {
//     setValues(p => ({ ...p, [name]: v }))
//   }

//   const submit = async (e) => {
//     e.preventDefault()
//     setError('')

//     const payload = {}

//     for (const f of fields) {
//       if (f.type === 'computed') {
//         payload[f.name] = f.compute(values)
//         continue
//       }

//       if (isBotForm && f.name === 'username_length') {
//         payload[f.name] = String(values.username || '')
//           .trim()
//           .replace(/^@/, '').length
//         continue
//       }

//       if (isBotForm && f.name === 'username_digit_count') {
//         const username = String(values.username || '')
//           .trim()
//           .replace(/^@/, '')

//         payload[f.name] = (username.match(/\d/g) || []).length
//         continue
//       }

//       const v = values[f.name]

//       if (f.type === 'number') {
//         if (v === '' || v === null || v === undefined || Number.isNaN(Number(v))) {
//           return setError(`${f.label}: enter a valid number`)
//         }

//         payload[f.name] = Number(v)

//       } else if (f.type === 'textarea') {
//         if (!String(v || '').trim()) {
//           return setError(`${f.label} is required`)
//         }

//         payload[f.name] = String(v).trim()

//       } else {
//         payload[f.name] = v
//       }
//     }

//     delete payload.username

//     setLoading(true)

//     try {
//       const data = await call(payload)
//       setResult(data)
//       onResult?.(data, payload)

//     } catch (err) {
//       setResult(null)
//       setError(err.message)

//     } finally {
//       setLoading(false)
//     }
//   }

//   return (
//     <form className="panel detector" onSubmit={submit}>
//       <div className="panel-heading">
//         <div>
//           <h3>{title}</h3>
//           {subtitle && <p>{subtitle}</p>}
//         </div>

//         {method && <MethodTag type={method} />}
//       </div>

//       {note && <div className="info-line">{note}</div>}

//       {/* Username Autofill */}
//       <div className="form-grid">
//         <label className="fld full" style={{ marginBottom: '10px' }}>
//           <span>Auto-fill from Username</span>

//           <input
//             type="text"
//             placeholder="Type username to auto-fill (e.g. @tech_world_24)"
//             value={values?.username || ''}
//             onChange={(e) => set('username', e.target.value)}
//           />

//           <small>Fill this to automatically load saved details.</small>
//         </label>
//       </div>

//       <div className="form-grid">
//         {fields.map((f) => (
//           <label key={f.name} className={`fld ${f.type === 'textarea' ? 'full' : ''}`}>
//             <span>{f.label}</span>

//             {f.type === 'select' ? (
//               <select
//                 value={String(values[f.name] ?? '')}
//                 onChange={(e) =>
//                   set(
//                     f.name,
//                     f.options.find(
//                       (o) => String(o.value) === e.target.value
//                     ).value
//                   )
//                 }
//               >
//                 {f.options.map((o) => (
//                   <option key={String(o.value)} value={String(o.value)}>
//                     {o.label}
//                   </option>
//                 ))}
//               </select>

//             ) : f.type === 'textarea' ? (
//               <textarea
//                 rows={4}
//                 value={values[f.name] ?? ''}
//                 onChange={(e) => set(f.name, e.target.value)}
//                 placeholder={f.placeholder}
//               />

//             ) : f.type === 'computed' ? (
//               <input
//                 value={
//                   Number.isFinite(f.compute(values))
//                     ? f.compute(values)
//                     : ''
//                 }
//                 disabled
//               />

//             ) : (
//               <input
//                 type="number"
//                 min={f.min ?? 0}
//                 max={f.max}
//                 step={f.step ?? 'any'}
//                 value={values[f.name] ?? ''}
//                 onChange={(e) => set(f.name, e.target.value)}
//                 readOnly={
//                   isBotForm &&
//                   ['username_length', 'username_digit_count'].includes(f.name)
//                 }
//               />
//             )}

//             {f.help && <small>{f.help}</small>}
//           </label>
//         ))}
//       </div>

//       {error && <div className="form-error">{error}</div>}

//       <button className="primary-btn" disabled={loading}>
//         {loading ? 'Analyzing...' : submitLabel}
//       </button>

//       {result && <ResultView data={result} method={method} />}
//     </form>
//   )
// }







// import { useState } from 'react'
// import { Heart, Check } from 'lucide-react'

// import {
//   detectFakeFollowers,
//   detectFakeLikes,
//   detectFakeEngagement,
//   detectSpamComment,
//   detectCoordinatedActivity,
// } from '../services/detectionService'

// import { useResults } from '../context/ResultsContext'
// import { summarize, levelFromScore } from '../utils/result'

// const COLOR = {
//   Low: '#10b981',
//   Medium: '#f59e0b',
//   High: '#ef4444',
// }

// const STATUS = {
//   Low: 'Authentic',
//   Medium: 'Suspicious',
//   High: 'Fake',
// }

// export default function FakeEngagement() {
//   const {
//     history = [],
//     logAnalysis,
//     saveResult,
//   } = useResults()

//   // Fake Engagement states
//   const [form, setForm] = useState({
//     name: '',
//     followers: '',
//     following: '',
//     likes: '',
//     comments: '',
//   })

//   const [result, setResult] = useState(null)
//   const [loading, setLoading] = useState(false)
//   const [error, setError] = useState('')
//   const [tab, setTab] = useState('spam')

//   // Spam Comment states
//   const [spamText, setSpamText] = useState('')
//   const [spamResult, setSpamResult] = useState(null)
//   const [spamLoading, setSpamLoading] = useState(false)
//   const [spamError, setSpamError] = useState('')

//   // Coordinated Activity states
//   const [activities, setActivities] = useState([
//     { account_id: '', timestamp: '', text: '' },
//     { account_id: '', timestamp: '', text: '' },
//     { account_id: '', timestamp: '', text: '' },
//   ])

//   const [timeWindow, setTimeWindow] = useState('5')
//   const [coordResult, setCoordResult] = useState(null)
//   const [coordLoading, setCoordLoading] = useState(false)
//   const [coordError, setCoordError] = useState('')

//   // Update form fields
//   const updateField = (key, value) => {
//     setForm((previous) => ({
//       ...previous,
//       [key]: value,
//     }))
//   }

//   // Username autofill
//   const handleNameChange = (e) => {
//     const username = e.target.value

//     setForm((previous) => ({
//       ...previous,
//       name: username,
//     }))

//     try {
//       const savedData = JSON.parse(
//         localStorage.getItem('accountsData') || '{}'
//       )

//       const normalized = username
//         .trim()
//         .replace(/^@/, '')
//         .toLowerCase()

//       const matchedKey = Object.keys(savedData).find(
//         (key) =>
//           String(key).trim().replace(/^@/, '').toLowerCase() === normalized
//       )

//       if (matchedKey) {
//         const account = savedData[matchedKey]

//         setForm((previous) => ({
//           ...previous,
//           name: username,
//           followers: account.followers ?? '',
//           following: account.following ?? '',
//           likes: account.avg_likes ?? '',
//           comments: account.avg_comments ?? '',
//         }))
//       } else {
//         setForm((previous) => ({
//           ...previous,
//           name: username,
//           followers: '',
//           following: '',
//           likes: '',
//           comments: '',
//         }))
//       }
//     } catch (err) {
//       console.error('Account autofill error:', err)
//     }
//   }

//   // Fake Engagement detection
//   const handleAnalyze = async () => {
//     setError('')
//     setResult(null)

//     const followers = Number(form.followers)
//     const following = Number(form.following)
//     const likes = Number(form.likes)
//     const comments = Number(form.comments)

//     if (
//       [followers, following, likes, comments].some(
//         (value) => !Number.isFinite(value) || value < 0
//       ) ||
//       form.followers === '' ||
//       form.following === '' ||
//       form.likes === '' ||
//       form.comments === ''
//     ) {
//       setError('Please enter valid numbers (0 or more).')
//       return
//     }

//     if (followers <= 0) {
//       setError('Followers count must be greater than zero.')
//       return
//     }

//     setLoading(true)

//     try {
//       const [
//         followersResponse,
//         likesResponse,
//         engagementResponse,
//       ] = await Promise.all([
//         detectFakeFollowers({
//           followers_count: followers,
//           following_count: following,
//         }),

//         detectFakeLikes({
//           followers_count: followers,
//           likes_count: likes,
//         }),

//         detectFakeEngagement({
//           followers_count: followers,
//           likes_count: likes,
//           comments_count: comments,
//         }),
//       ])

//       const checks = [
//         ['Fake Followers', summarize(followersResponse)],
//         ['Fake Likes', summarize(likesResponse)],
//         ['Fake Engagement', summarize(engagementResponse)],
//       ]

//       const risk =
//         checks.reduce(
//           (total, [, item]) =>
//             total + (Number(item?.score) || 0),
//           0
//         ) / checks.length

//       const authenticity = Math.max(
//         0,
//         Math.min(100, 100 - risk)
//       )

//       const engagementRate =
//         ((likes + comments) / followers) * 100

//       const level = levelFromScore(risk)

//       const analysisResult = {
//         checks,
//         risk,
//         authentic: authenticity,
//         rate: engagementRate,
//         raw: {
//           followers: followersResponse,
//           likes: likesResponse,
//           engagement: engagementResponse,
//         },
//       }

//       setResult(analysisResult)

//       saveResult('fakeEngagement', engagementResponse)

//       logAnalysis({
//         account: form.name.trim() || 'Engagement check',
//         kind: 'Engagement',
//         score: risk,
//         level,
//         flagged: level !== 'Low',
//         extra: {
//           rate: engagementRate,
//         },
//       })
//     } catch (err) {
//       console.error('Engagement analysis failed:', err)

//       setError(
//         err?.message ||
//         'Unable to analyze engagement. Please try again.'
//       )
//     } finally {
//       setLoading(false)
//     }
//   }

//   // Spam Comment detection
//   const handleSpamAnalyze = async () => {
//     setSpamError('')
//     setSpamResult(null)

//     if (!spamText.trim()) {
//       setSpamError('Please enter a comment.')
//       return
//     }

//     setSpamLoading(true)

//     try {
//       const response = await detectSpamComment(spamText.trim())
//       setSpamResult(response)
//     } catch (err) {
//       console.error('Spam comment detection failed:', err)

//       const detail = err?.response?.data?.detail

//       setSpamError(
//         typeof detail === 'string'
//           ? detail
//           : Array.isArray(detail)
//             ? detail.map((item) => item.msg).join(', ')
//             : err?.message ||
//               'Unable to analyze comment. Please try again.'
//       )
//     } finally {
//       setSpamLoading(false)
//     }
//   }

//   // Update coordinated activity fields
//   const updateActivity = (index, key, value) => {
//     setActivities((previous) =>
//       previous.map((item, i) =>
//         i === index ? { ...item, [key]: value } : item
//       )
//     )
//   }

//   // Add activity
//   const addActivity = () => {
//     setActivities((previous) => [
//       ...previous,
//       { account_id: '', timestamp: '', text: '' },
//     ])
//   }

//   // Remove activity
//   const removeActivity = (index) => {
//     setActivities((previous) =>
//       previous.filter((_, i) => i !== index)
//     )
//   }

//   // Coordinated Activity detection
//   const handleCoordinatedAnalyze = async () => {
//     setCoordError('')
//     setCoordResult(null)

//     const validActivities = activities.filter(
//       (item) =>
//         item.account_id.trim() &&
//         item.timestamp &&
//         item.text.trim()
//     )

//     if (validActivities.length < 2) {
//       setCoordError(
//         'Please enter at least 2 complete activities.'
//       )
//       return
//     }

//     const windowMinutes = Number(timeWindow)

//     if (!Number.isFinite(windowMinutes) || windowMinutes <= 0) {
//       setCoordError('Please enter a valid time window.')
//       return
//     }

//     const invalidDate = validActivities.some(
//       (item) => Number.isNaN(new Date(item.timestamp).getTime())
//     )

//     if (invalidDate) {
//       setCoordError('Please enter valid activity dates and times.')
//       return
//     }

//     setCoordLoading(true)

//     try {
//       const payload = {
//         activities: validActivities.map((item) => ({
//           account_id: item.account_id.trim(),
//           timestamp: new Date(item.timestamp).toISOString(),
//           text: item.text.trim(),
//         })),
//         time_window_minutes: windowMinutes,
//       }

//       const response = await detectCoordinatedActivity(payload)

//       setCoordResult(response)
//     } catch (err) {
//       console.error(
//         'Coordinated activity detection failed:',
//         err
//       )

//       const detail = err?.response?.data?.detail

//       setCoordError(
//         typeof detail === 'string'
//           ? detail
//           : Array.isArray(detail)
//             ? detail.map((item) => item.msg).join(', ')
//             : err?.message ||
//               'Unable to analyze coordinated activity.'
//       )
//     } finally {
//       setCoordLoading(false)
//     }
//   }

//   // Estimated counts
//   const totalFollowers = Number(form.followers) || 0

//   const realCount = Math.round(
//     ((result?.authentic || 0) / 100) * totalFollowers
//   )

//   const fakeCount = Math.max(
//     0,
//     totalFollowers - realCount
//   )

//   // Recent analysis
//   const rows = (
//     Array.isArray(history) ? history : []
//   )
//     .filter((item) => item?.kind === 'Engagement')
//     .slice(0, 5)

//   // Insights
//   const insights = result
//     ? [
//         `Engagement rate is ${result.rate.toFixed(1)}% of followers.`,

//         ...result.checks
//           .filter(
//             ([, item]) =>
//               item?.level && item.level !== 'Low'
//           )
//           .map(
//             ([name, item]) =>
//               `${name} risk is ${item.level}.`
//           ),

//         ...(result.checks.every(
//           ([, item]) => item?.level === 'Low'
//         )
//           ? ['All engagement checks look authentic.']
//           : []),
//       ]
//     : []

//   // Spam result formatting
//   const spamLabel = String(
//     spamResult?.result?.predicted_label || ''
//   ).toLowerCase()

//   const isSpam = spamLabel === 'spam'

//   const confidence = Number(
//     spamResult?.result?.confidence
//   )

//   return (
//     <div className="page-stack">

//       {/* Main Form and Result */}
//       <section className="dash-grid">

//         <div className="panel">

//           <div className="hero small-hero">
//             <div className="hero-icon pink">
//               <Heart size={30} />
//             </div>

//             <div>
//               <h3>Fake Engagement</h3>
//               <p>
//                 Analyze engagement quality on your posts.
//               </p>
//             </div>
//           </div>

//           <div className="form-grid">

//             <label className="fld full">
//               <span>Account / post name (optional)</span>

//               <input
//                 type="text"
//                 value={form.name}
//                 onChange={handleNameChange}
//                 placeholder="Enter username to auto-fill..."
//               />
//             </label>

//             {[
//               ['followers', 'Followers'],
//               ['following', 'Following'],
//               ['likes', 'Likes (per post)'],
//               ['comments', 'Comments (per post)'],
//             ].map(([key, label]) => (
//               <label className="fld" key={key}>
//                 <span>{label}</span>

//                 <input
//                   type="number"
//                   min="0"
//                   value={form[key]}
//                   onChange={(e) =>
//                     updateField(key, e.target.value)
//                   }
//                   placeholder="0"
//                 />
//               </label>
//             ))}

//           </div>

//           {error && (
//             <div className="form-error">
//               {error}
//             </div>
//           )}

//           <button
//             className="primary-btn"
//             onClick={handleAnalyze}
//             disabled={loading}
//           >
//             {loading ? 'Analyzing...' : 'Analyze Now'}
//           </button>

//           <p className="muted-text">
//             Rule-based ratio estimates from the backend.
//             Account data can be entered manually or auto-filled.
//           </p>

//         </div>

//         {/* Analysis Result */}
//         <div className="panel">

//           <div className="panel-heading">
//             <div>
//               <h3>Analysis Result</h3>
//             </div>
//           </div>

//           {!result ? (
//             <p className="muted-text center-text">
//               Run an analysis to see the result.
//             </p>
//           ) : (

//             <div className="risk-row">

//               <div
//                 style={{
//                   display: 'flex',
//                   flexDirection: 'column',
//                   alignItems: 'center',
//                 }}
//               >

//                 <div
//                   style={{
//                     width: 140,
//                     height: 140,
//                     borderRadius: '50%',
//                     background: `conic-gradient(
//                       #10b981 ${result.authentic}%,
//                       #ef4444 ${result.authentic}% 100%
//                     )`,
//                     display: 'flex',
//                     alignItems: 'center',
//                     justifyContent: 'center',
//                   }}
//                 >
//                   <div
//                     style={{
//                       width: 105,
//                       height: 105,
//                       borderRadius: '50%',
//                       background: 'var(--panel, #fff)',
//                       display: 'flex',
//                       flexDirection: 'column',
//                       alignItems: 'center',
//                       justifyContent: 'center',
//                     }}
//                   >
//                     <strong>
//                       {Math.round(result.authentic)}%
//                     </strong>
//                     <span>Authentic</span>
//                   </div>
//                 </div>

//                 <div
//                   style={{
//                     textAlign: 'center',
//                     marginTop: 10,
//                     fontSize: 13,
//                     color: '#94a3b8',
//                   }}
//                 >
//                   Est. Real:{' '}
//                   <strong style={{ color: '#10b981' }}>
//                     {realCount}
//                   </strong>

//                   {' | '}

//                   Est. Fake:{' '}
//                   <strong style={{ color: '#ef4444' }}>
//                     {fakeCount}
//                   </strong>
//                 </div>

//               </div>

//               <div className="legend wide">

//                 {result.checks.map(([name, item]) => {
//                   const level = item?.level || 'Low'

//                   return (
//                     <div key={name}>
//                       <span>
//                         <i
//                           style={{
//                             background:
//                               COLOR[level] || '#94a3b8',
//                           }}
//                         />
//                         {name}
//                       </span>

//                       <strong>{level}</strong>
//                     </div>
//                   )
//                 })}

//               </div>

//             </div>
//           )}

//         </div>

//       </section>

//       {/* Recent Analysis and Insights */}
//       <section className="dash-grid">

//         <div className="panel">

//           <div className="panel-heading">
//             <div>
//               <h3>Recent Analysis</h3>
//             </div>
//           </div>

//           <div className="table-wrap">
//             <table>

//               <thead>
//                 <tr>
//                   <th>Name</th>
//                   <th>Engagement Rate</th>
//                   <th>Authenticity</th>
//                   <th>Status</th>
//                 </tr>
//               </thead>

//               <tbody>

//                 {rows.map((item, index) => {
//                   const level = item.level || 'Low'
//                   const rate = Number(item.extra?.rate) || 0
//                   const score = Number(item.score) || 0

//                   return (
//                     <tr key={item.id || index}>
//                       <td>{item.account || 'Unknown'}</td>

//                       <td>{rate.toFixed(1)}%</td>

//                       <td>
//                         {Math.round(100 - score)}%
//                       </td>

//                       <td>
//                         <span
//                           className={`risk-badge ${
//                             String(level).toLowerCase()
//                           }`}
//                         >
//                           {STATUS[level] || 'Unknown'}
//                         </span>
//                       </td>
//                     </tr>
//                   )
//                 })}

//                 {rows.length === 0 && (
//                   <tr>
//                     <td colSpan="4" className="empty-row">
//                       No analysis yet.
//                     </td>
//                   </tr>
//                 )}

//               </tbody>

//             </table>
//           </div>

//         </div>

//         {/* Insights */}
//         <div className="panel">

//           <div className="panel-heading">
//             <div>
//               <h3>Insights</h3>
//             </div>
//           </div>

//           <ul className="result-list">

//             {insights.length === 0 && (
//               <li>
//                 <span className="muted-text">
//                   Insights appear after an analysis.
//                 </span>
//               </li>
//             )}

//             {insights.map((item, index) => (
//               <li key={index}>
//                 <span>
//                   <Check size={14} />
//                   {item}
//                 </span>
//               </li>
//             ))}

//           </ul>

//         </div>

//       </section>

//       {/* Spam Comment and Coordinated Activity */}
//       <section className="panel">

//         <div className="tabs">

//           <button
//             className={tab === 'spam' ? 'on' : ''}
//             onClick={() => setTab('spam')}
//           >
//             Spam Comment
//           </button>

//           <button
//             className={tab === 'coord' ? 'on' : ''}
//             onClick={() => setTab('coord')}
//           >
//             Coordinated Activity
//           </button>

//         </div>

//         <div style={{ padding: 20 }}>

//           {tab === 'spam' ? (
//             <>
//               <h3>Spam Comment Detection</h3>

//               <p className="muted-text">
//                 Enter a comment to check whether it is spam or genuine.
//               </p>

//               <label className="fld full">
//                 <span>Enter Comment</span>

//                 <textarea
//                   value={spamText}
//                   onChange={(e) => {
//                     setSpamText(e.target.value)
//                     setSpamResult(null)
//                     setSpamError('')
//                   }}
//                   placeholder="Type a comment here..."
//                   rows={4}
//                   disabled={spamLoading}
//                 />
//               </label>

//               {spamError && (
//                 <div className="form-error">
//                   {spamError}
//                 </div>
//               )}

//               <button
//                 className="primary-btn"
//                 onClick={handleSpamAnalyze}
//                 disabled={spamLoading}
//               >
//                 {spamLoading ? 'Analyzing...' : 'Analyze Comment'}
//               </button>

//               {/* Spam Result */}
//               {spamResult !== null && (
//                 <div
//                   className="panel"
//                   style={{
//                     marginTop: 20,
//                     padding: 20,
//                     border: `1px solid ${
//                       isSpam ? '#ef4444' : '#10b981'
//                     }`,
//                   }}
//                 >

//                   <div
//                     style={{
//                       display: 'flex',
//                       alignItems: 'center',
//                       justifyContent: 'space-between',
//                       flexWrap: 'wrap',
//                       gap: 10,
//                     }}
//                   >
//                     <h3>Spam Detection Result</h3>

//                     <span
//                       style={{
//                         background: isSpam
//                           ? 'rgba(239,68,68,0.12)'
//                           : 'rgba(16,185,129,0.12)',
//                         color: isSpam ? '#ef4444' : '#10b981',
//                         padding: '7px 14px',
//                         borderRadius: 20,
//                         fontSize: 13,
//                         fontWeight: 600,
//                       }}
//                     >
//                       {isSpam ? 'Spam Detected' : 'Not Spam'}
//                     </span>
//                   </div>

//                   {spamResult?.result ? (
//                     <>
//                       <div style={{ marginTop: 20 }}>

//                         <h2
//                           style={{
//                             fontSize: 32,
//                             color: isSpam ? '#ef4444' : '#10b981',
//                             margin: 0,
//                           }}
//                         >
//                           {Number.isFinite(confidence)
//                             ? `${confidence.toFixed(2)}%`
//                             : 'N/A'}
//                         </h2>

//                         <p className="muted-text">
//                           Model Confidence
//                         </p>

//                       </div>

//                       <div
//                         style={{
//                           display: 'grid',
//                           gap: 12,
//                           marginTop: 15,
//                         }}
//                       >
//                         <div>
//                           <strong>Prediction: </strong>
//                           {spamLabel.toUpperCase()}
//                         </div>

//                         <div>
//                           <strong>Analysis Type: </strong>
//                           {spamResult.result.analysis_type || 'N/A'}
//                         </div>

//                         <div>
//                           <strong>Message: </strong>
//                           {spamResult.message || 'Analysis completed.'}
//                         </div>
//                       </div>

//                     </>
//                   ) : (
//                     <p className="muted-text">
//                       {typeof spamResult === 'string'
//                         ? spamResult
//                         : JSON.stringify(spamResult)}
//                     </p>
//                   )}

//                 </div>
//               )}

//             </>
//           ) : (
//             <>
//               <h3>Coordinated Activity Detection</h3>

//               <p className="muted-text">
//                 Check whether multiple accounts perform similar
//                 activities within a short time period.
//               </p>

//               <div className="form-grid">

//                 <label className="fld full">
//                   <span>Time Window (Minutes)</span>

//                   <input
//                     type="number"
//                     min="1"
//                     value={timeWindow}
//                     onChange={(e) => {
//                       setTimeWindow(e.target.value)
//                       setCoordResult(null)
//                       setCoordError('')
//                     }}
//                   />
//                 </label>

//                 {activities.map((activity, index) => (
//                   <div className="fld full" key={index}>

//                     <h4>Activity {index + 1}</h4>

//                     <label className="fld">
//                       <span>Account ID / Username</span>

//                       <input
//                         type="text"
//                         value={activity.account_id}
//                         onChange={(e) =>
//                           updateActivity(
//                             index,
//                             'account_id',
//                             e.target.value
//                           )
//                         }
//                         placeholder="user101"
//                       />
//                     </label>

//                     <label className="fld">
//                       <span>Activity Date & Time</span>

//                       <input
//                         type="datetime-local"
//                         value={activity.timestamp}
//                         onChange={(e) =>
//                           updateActivity(
//                             index,
//                             'timestamp',
//                             e.target.value
//                           )
//                         }
//                       />
//                     </label>

//                     <label className="fld">
//                       <span>Comment / Activity Text</span>

//                       <textarea
//                         rows={2}
//                         value={activity.text}
//                         onChange={(e) =>
//                           updateActivity(
//                             index,
//                             'text',
//                             e.target.value
//                           )
//                         }
//                         placeholder="Follow my account now"
//                       />
//                     </label>

//                     {activities.length > 2 && (
//                       <button
//                         type="button"
//                         className="primary-btn"
//                         onClick={() => removeActivity(index)}
//                       >
//                         Remove Activity
//                       </button>
//                     )}

//                   </div>
//                 ))}

//               </div>

//               <button
//                 type="button"
//                 className="primary-btn"
//                 onClick={addActivity}
//               >
//                 + Add Activity
//               </button>

//               {coordError && (
//                 <div className="form-error">
//                   {coordError}
//                 </div>
//               )}

//               <button
//                 className="primary-btn"
//                 onClick={handleCoordinatedAnalyze}
//                 disabled={coordLoading}
//               >
//                 {coordLoading
//                   ? 'Analyzing...'
//                   : 'Analyze Coordinated Activity'}
//               </button>

//               {/* Coordinated Activity Result */}
//               {coordResult?.result && (
//                 <div
//                   className="panel"
//                   style={{
//                     marginTop: 20,
//                     padding: 20,
//                     border: `1px solid ${
//                       coordResult.result.coordinated_activity_detected
//                         ? '#ef4444'
//                         : '#10b981'
//                     }`,
//                   }}
//                 >

//                   <h3>Coordinated Activity Result</h3>

//                   <h2
//                     style={{
//                       color:
//                         coordResult.result.coordinated_activity_detected
//                           ? '#ef4444'
//                           : '#10b981',
//                     }}
//                   >
//                     {coordResult.result.coordinated_activity_detected
//                       ? 'Coordinated Activity Detected'
//                       : 'No Coordinated Activity Detected'}
//                   </h2>

//                   <p>
//                     <strong>Groups Found: </strong>
//                     {coordResult.result.groups_found}
//                   </p>

//                   <p>
//                     <strong>Analysis Type: </strong>
//                     {coordResult.result.analysis_type || 'N/A'}
//                   </p>

//                   {coordResult.result.coordinated_groups?.map(
//                     (group, index) => (
//                       <div
//                         key={index}
//                         style={{ marginTop: 15 }}
//                       >
//                         <h4>Group {index + 1}</h4>

//                         <p>
//                           <strong>Accounts: </strong>
//                           {group.accounts?.join(', ')}
//                         </p>

//                         <p>
//                           <strong>Activity: </strong>
//                           {group.activity_text}
//                         </p>

//                         <p>
//                           <strong>Time Window: </strong>
//                           {group.time_window_minutes} minutes
//                         </p>
//                       </div>
//                     )
//                   )}

//                   <p className="muted-text" style={{ marginTop: 15 }}>
//                     {coordResult.result.warning}
//                   </p>

//                 </div>
//               )}

//             </>
//           )}

//         </div>

//       </section>

//     </div>
//   )
// }




// // import { useState } from 'react'
// // import { Heart, Check } from 'lucide-react'

// // import {
// //   detectFakeFollowers,
// //   detectFakeLikes,
// //   detectFakeEngagement,
// //   detectSpamComment,
// // } from '../services/detectionService'

// // import { useResults } from '../context/ResultsContext'
// // import { summarize, levelFromScore } from '../utils/result'

// // const COLOR = {
// //   Low: '#10b981',
// //   Medium: '#f59e0b',
// //   High: '#ef4444',
// // }

// // const STATUS = {
// //   Low: 'Authentic',
// //   Medium: 'Suspicious',
// //   High: 'Fake',
// // }

// // export default function FakeEngagement() {
// //   const {
// //     history = [],
// //     logAnalysis,
// //     saveResult,
// //   } = useResults()

// //   const [form, setForm] = useState({
// //     name: '',
// //     followers: '',
// //     following: '',
// //     likes: '',
// //     comments: '',
// //   })

// //   const [result, setResult] = useState(null)
// //   const [loading, setLoading] = useState(false)
// //   const [error, setError] = useState('')
// //   const [tab, setTab] = useState('spam')

// //   // Spam comment states
// //   const [spamText, setSpamText] = useState('')
// //   const [spamResult, setSpamResult] = useState(null)
// //   const [spamLoading, setSpamLoading] = useState(false)
// //   const [spamError, setSpamError] = useState('')

// //   const updateField = (key, value) => {
// //     setForm((previous) => ({
// //       ...previous,
// //       [key]: value,
// //     }))
// //   }

// //   // Username autofill
// //   const handleNameChange = (e) => {
// //     const username = e.target.value

// //     setForm((previous) => ({
// //       ...previous,
// //       name: username,
// //     }))

// //     try {
// //       const savedData = JSON.parse(
// //         localStorage.getItem('accountsData') || '{}'
// //       )

// //       const normalized = username
// //         .trim()
// //         .replace(/^@/, '')
// //         .toLowerCase()

// //       const matchedKey = Object.keys(savedData).find(
// //         (key) =>
// //           String(key).trim().replace(/^@/, '').toLowerCase() === normalized
// //       )

// //       if (matchedKey) {
// //         const account = savedData[matchedKey]

// //         setForm((previous) => ({
// //           ...previous,
// //           name: username,
// //           followers: account.followers ?? '',
// //           following: account.following ?? '',
// //           likes: account.avg_likes ?? '',
// //           comments: account.avg_comments ?? '',
// //         }))
// //       } else {
// //         setForm((previous) => ({
// //           ...previous,
// //           name: username,
// //           followers: '',
// //           following: '',
// //           likes: '',
// //           comments: '',
// //         }))
// //       }
// //     } catch (err) {
// //       console.error('Account autofill error:', err)
// //     }
// //   }

// //   // Fake engagement detection
// //   const handleAnalyze = async () => {
// //     setError('')
// //     setResult(null)

// //     const followers = Number(form.followers)
// //     const following = Number(form.following)
// //     const likes = Number(form.likes)
// //     const comments = Number(form.comments)

// //     if (
// //       [followers, following, likes, comments].some(
// //         (value) => !Number.isFinite(value) || value < 0
// //       ) ||
// //       form.followers === '' ||
// //       form.following === '' ||
// //       form.likes === '' ||
// //       form.comments === ''
// //     ) {
// //       setError('Please enter valid numbers (0 or more).')
// //       return
// //     }

// //     if (followers <= 0) {
// //       setError('Followers count must be greater than zero.')
// //       return
// //     }

// //     setLoading(true)

// //     try {
// //       const [
// //         followersResponse,
// //         likesResponse,
// //         engagementResponse,
// //       ] = await Promise.all([
// //         detectFakeFollowers({
// //           followers_count: followers,
// //           following_count: following,
// //         }),

// //         detectFakeLikes({
// //           followers_count: followers,
// //           likes_count: likes,
// //         }),

// //         detectFakeEngagement({
// //           followers_count: followers,
// //           likes_count: likes,
// //           comments_count: comments,
// //         }),
// //       ])

// //       const checks = [
// //         ['Fake Followers', summarize(followersResponse)],
// //         ['Fake Likes', summarize(likesResponse)],
// //         ['Fake Engagement', summarize(engagementResponse)],
// //       ]

// //       const risk =
// //         checks.reduce(
// //           (total, [, item]) =>
// //             total + (Number(item?.score) || 0),
// //           0
// //         ) / checks.length

// //       const authenticity = Math.max(
// //         0,
// //         Math.min(100, 100 - risk)
// //       )

// //       const engagementRate =
// //         ((likes + comments) / followers) * 100

// //       const level = levelFromScore(risk)

// //       const analysisResult = {
// //         checks,
// //         risk,
// //         authentic: authenticity,
// //         rate: engagementRate,
// //         raw: {
// //           followers: followersResponse,
// //           likes: likesResponse,
// //           engagement: engagementResponse,
// //         },
// //       }

// //       setResult(analysisResult)

// //       saveResult('fakeEngagement', engagementResponse)

// //       logAnalysis({
// //         account: form.name.trim() || 'Engagement check',
// //         kind: 'Engagement',
// //         score: risk,
// //         level,
// //         flagged: level !== 'Low',
// //         extra: {
// //           rate: engagementRate,
// //         },
// //       })
// //     } catch (err) {
// //       console.error('Engagement analysis failed:', err)

// //       setError(
// //         err?.message ||
// //         'Unable to analyze engagement. Please try again.'
// //       )
// //     } finally {
// //       setLoading(false)
// //     }
// //   }

// //   // Spam comment detection
// //   const handleSpamAnalyze = async () => {
// //     setSpamError('')
// //     setSpamResult(null)

// //     if (!spamText.trim()) {
// //       setSpamError('Please enter a comment.')
// //       return
// //     }

// //     setSpamLoading(true)

// //     try {
// //       const response = await detectSpamComment(spamText.trim())
// //       setSpamResult(response)
// //     } catch (err) {
// //       console.error('Spam comment detection failed:', err)

// //       const detail = err?.response?.data?.detail

// //       setSpamError(
// //         typeof detail === 'string'
// //           ? detail
// //           : Array.isArray(detail)
// //             ? detail.map((item) => item.msg).join(', ')
// //             : err?.message ||
// //               'Unable to analyze comment. Please try again.'
// //       )
// //     } finally {
// //       setSpamLoading(false)
// //     }
// //   }

// //   // Estimated counts
// //   const totalFollowers = Number(form.followers) || 0

// //   const realCount = Math.round(
// //     ((result?.authentic || 0) / 100) * totalFollowers
// //   )

// //   const fakeCount = Math.max(
// //     0,
// //     totalFollowers - realCount
// //   )

// //   // Recent analysis
// //   const rows = (
// //     Array.isArray(history) ? history : []
// //   )
// //     .filter((item) => item?.kind === 'Engagement')
// //     .slice(0, 5)

// //   // Insights
// //   const insights = result
// //     ? [
// //         `Engagement rate is ${result.rate.toFixed(1)}% of followers.`,

// //         ...result.checks
// //           .filter(
// //             ([, item]) =>
// //               item?.level && item.level !== 'Low'
// //           )
// //           .map(
// //             ([name, item]) =>
// //               `${name} risk is ${item.level}.`
// //           ),

// //         ...(result.checks.every(
// //           ([, item]) => item?.level === 'Low'
// //         )
// //           ? ['All engagement checks look authentic.']
// //           : []),
// //       ]
// //     : []

// //   // Spam result formatting
// //   const spamLabel = String(
// //     spamResult?.result?.predicted_label || ''
// //   ).toLowerCase()

// //   const isSpam = spamLabel === 'spam'

// //   const confidence = Number(
// //     spamResult?.result?.confidence
// //   )

// //   return (
// //     <div className="page-stack">

// //       {/* Main Form and Result */}
// //       <section className="dash-grid">

// //         <div className="panel">

// //           <div className="hero small-hero">
// //             <div className="hero-icon pink">
// //               <Heart size={30} />
// //             </div>

// //             <div>
// //               <h3>Fake Engagement</h3>
// //               <p>
// //                 Analyze engagement quality on your posts.
// //               </p>
// //             </div>
// //           </div>

// //           <div className="form-grid">

// //             <label className="fld full">
// //               <span>Account / post name (optional)</span>

// //               <input
// //                 type="text"
// //                 value={form.name}
// //                 onChange={handleNameChange}
// //                 placeholder="Enter username to auto-fill..."
// //               />
// //             </label>

// //             {[
// //               ['followers', 'Followers'],
// //               ['following', 'Following'],
// //               ['likes', 'Likes (per post)'],
// //               ['comments', 'Comments (per post)'],
// //             ].map(([key, label]) => (
// //               <label className="fld" key={key}>
// //                 <span>{label}</span>

// //                 <input
// //                   type="number"
// //                   min="0"
// //                   value={form[key]}
// //                   onChange={(e) =>
// //                     updateField(key, e.target.value)
// //                   }
// //                   placeholder="0"
// //                 />
// //               </label>
// //             ))}

// //           </div>

// //           {error && (
// //             <div className="form-error">
// //               {error}
// //             </div>
// //           )}

// //           <button
// //             className="primary-btn"
// //             onClick={handleAnalyze}
// //             disabled={loading}
// //           >
// //             {loading ? 'Analyzing...' : 'Analyze Now'}
// //           </button>

// //           <p className="muted-text">
// //             Rule-based ratio estimates from the backend.
// //             Account data can be entered manually or auto-filled.
// //           </p>

// //         </div>

// //         {/* Analysis Result */}
// //         <div className="panel">

// //           <div className="panel-heading">
// //             <div>
// //               <h3>Analysis Result</h3>
// //             </div>
// //           </div>

// //           {!result ? (
// //             <p className="muted-text center-text">
// //               Run an analysis to see the result.
// //             </p>
// //           ) : (

// //             <div className="risk-row">

// //               <div
// //                 style={{
// //                   display: 'flex',
// //                   flexDirection: 'column',
// //                   alignItems: 'center',
// //                 }}
// //               >

// //                 <div
// //                   style={{
// //                     width: 140,
// //                     height: 140,
// //                     borderRadius: '50%',
// //                     background: `conic-gradient(
// //                       #10b981 ${result.authentic}%,
// //                       #ef4444 ${result.authentic}% 100%
// //                     )`,
// //                     display: 'flex',
// //                     alignItems: 'center',
// //                     justifyContent: 'center',
// //                   }}
// //                 >
// //                   <div
// //                     style={{
// //                       width: 105,
// //                       height: 105,
// //                       borderRadius: '50%',
// //                       background: 'var(--panel, #fff)',
// //                       display: 'flex',
// //                       flexDirection: 'column',
// //                       alignItems: 'center',
// //                       justifyContent: 'center',
// //                     }}
// //                   >
// //                     <strong>
// //                       {Math.round(result.authentic)}%
// //                     </strong>
// //                     <span>Authentic</span>
// //                   </div>
// //                 </div>

// //                 <div
// //                   style={{
// //                     textAlign: 'center',
// //                     marginTop: 10,
// //                     fontSize: 13,
// //                     color: '#94a3b8',
// //                   }}
// //                 >
// //                   Est. Real:{' '}
// //                   <strong style={{ color: '#10b981' }}>
// //                     {realCount}
// //                   </strong>

// //                   {' | '}

// //                   Est. Fake:{' '}
// //                   <strong style={{ color: '#ef4444' }}>
// //                     {fakeCount}
// //                   </strong>
// //                 </div>

// //               </div>

// //               <div className="legend wide">

// //                 {result.checks.map(([name, item]) => {
// //                   const level = item?.level || 'Low'

// //                   return (
// //                     <div key={name}>
// //                       <span>
// //                         <i
// //                           style={{
// //                             background:
// //                               COLOR[level] || '#94a3b8',
// //                           }}
// //                         />
// //                         {name}
// //                       </span>

// //                       <strong>{level}</strong>
// //                     </div>
// //                   )
// //                 })}

// //               </div>

// //             </div>
// //           )}

// //         </div>

// //       </section>

// //       {/* Recent Analysis and Insights */}
// //       <section className="dash-grid">

// //         <div className="panel">

// //           <div className="panel-heading">
// //             <div>
// //               <h3>Recent Analysis</h3>
// //             </div>
// //           </div>

// //           <div className="table-wrap">
// //             <table>

// //               <thead>
// //                 <tr>
// //                   <th>Name</th>
// //                   <th>Engagement Rate</th>
// //                   <th>Authenticity</th>
// //                   <th>Status</th>
// //                 </tr>
// //               </thead>

// //               <tbody>

// //                 {rows.map((item, index) => {
// //                   const level = item.level || 'Low'
// //                   const rate = Number(item.extra?.rate) || 0
// //                   const score = Number(item.score) || 0

// //                   return (
// //                     <tr key={item.id || index}>
// //                       <td>{item.account || 'Unknown'}</td>

// //                       <td>{rate.toFixed(1)}%</td>

// //                       <td>
// //                         {Math.round(100 - score)}%
// //                       </td>

// //                       <td>
// //                         <span
// //                           className={`risk-badge ${
// //                             String(level).toLowerCase()
// //                           }`}
// //                         >
// //                           {STATUS[level] || 'Unknown'}
// //                         </span>
// //                       </td>
// //                     </tr>
// //                   )
// //                 })}

// //                 {rows.length === 0 && (
// //                   <tr>
// //                     <td colSpan="4" className="empty-row">
// //                       No analysis yet.
// //                     </td>
// //                   </tr>
// //                 )}

// //               </tbody>

// //             </table>
// //           </div>

// //         </div>

// //         {/* Insights */}
// //         <div className="panel">

// //           <div className="panel-heading">
// //             <div>
// //               <h3>Insights</h3>
// //             </div>
// //           </div>

// //           <ul className="result-list">

// //             {insights.length === 0 && (
// //               <li>
// //                 <span className="muted-text">
// //                   Insights appear after an analysis.
// //                 </span>
// //               </li>
// //             )}

// //             {insights.map((item, index) => (
// //               <li key={index}>
// //                 <span>
// //                   <Check size={14} />
// //                   {item}
// //                 </span>
// //               </li>
// //             ))}

// //           </ul>

// //         </div>

// //       </section>

// //       {/* Spam Comment and Coordinated Activity */}
// //       <section className="panel">

// //         <div className="tabs">

// //           <button
// //             className={tab === 'spam' ? 'on' : ''}
// //             onClick={() => setTab('spam')}
// //           >
// //             Spam Comment
// //           </button>

// //           <button
// //             className={tab === 'coord' ? 'on' : ''}
// //             onClick={() => setTab('coord')}
// //           >
// //             Coordinated Activity
// //           </button>

// //         </div>

// //         <div style={{ padding: 20 }}>

// //           {tab === 'spam' ? (
// //             <>
// //               <h3>Spam Comment Detection</h3>

// //               <p className="muted-text">
// //                 Enter a comment to check whether it is spam or genuine.
// //               </p>

// //               <label className="fld full">
// //                 <span>Enter Comment</span>

// //                 <textarea
// //                   value={spamText}
// //                   onChange={(e) => {
// //                     setSpamText(e.target.value)
// //                     setSpamResult(null)
// //                     setSpamError('')
// //                   }}
// //                   placeholder="Type a comment here..."
// //                   rows={4}
// //                   disabled={spamLoading}
// //                 />
// //               </label>

// //               {spamError && (
// //                 <div className="form-error">
// //                   {spamError}
// //                 </div>
// //               )}

// //               <button
// //                 className="primary-btn"
// //                 onClick={handleSpamAnalyze}
// //                 disabled={spamLoading}
// //               >
// //                 {spamLoading ? 'Analyzing...' : 'Analyze Comment'}
// //               </button>

// //               {/* Professional Spam Result Card */}
// //               {spamResult !== null && (
// //                 <div
// //                   className="panel"
// //                   style={{
// //                     marginTop: 20,
// //                     padding: 20,
// //                     border: `1px solid ${
// //                       isSpam ? '#ef4444' : '#10b981'
// //                     }`,
// //                   }}
// //                 >

// //                   <div
// //                     style={{
// //                       display: 'flex',
// //                       alignItems: 'center',
// //                       justifyContent: 'space-between',
// //                       flexWrap: 'wrap',
// //                       gap: 10,
// //                     }}
// //                   >
// //                     <h3>Spam Detection Result</h3>

// //                     <span
// //                       style={{
// //                         background: isSpam
// //                           ? 'rgba(239,68,68,0.12)'
// //                           : 'rgba(16,185,129,0.12)',
// //                         color: isSpam ? '#ef4444' : '#10b981',
// //                         padding: '7px 14px',
// //                         borderRadius: 20,
// //                         fontSize: 13,
// //                         fontWeight: 600,
// //                       }}
// //                     >
// //                       {isSpam ? 'Spam Detected' : 'Not Spam'}
// //                     </span>
// //                   </div>

// //                   {spamResult?.result ? (
// //                     <>
// //                       <div style={{ marginTop: 20 }}>

// //                         <h2
// //                           style={{
// //                             fontSize: 32,
// //                             color: isSpam ? '#ef4444' : '#10b981',
// //                             margin: 0,
// //                           }}
// //                         >
// //                           {Number.isFinite(confidence)
// //                             ? `${confidence.toFixed(2)}%`
// //                             : 'N/A'}
// //                         </h2>

// //                         <p className="muted-text">
// //                           Model Confidence
// //                         </p>

// //                       </div>

// //                       <div
// //                         style={{
// //                           display: 'grid',
// //                           gap: 12,
// //                           marginTop: 15,
// //                         }}
// //                       >
// //                         <div>
// //                           <strong>Prediction: </strong>
// //                           {spamLabel.toUpperCase()}
// //                         </div>

// //                         <div>
// //                           <strong>Analysis Type: </strong>
// //                           {spamResult.result.analysis_type || 'N/A'}
// //                         </div>

// //                         <div>
// //                           <strong>Message: </strong>
// //                           {spamResult.message || 'Analysis completed.'}
// //                         </div>
// //                       </div>

// //                     </>
// //                   ) : (
// //                     <p className="muted-text">
// //                       {typeof spamResult === 'string'
// //                         ? spamResult
// //                         : JSON.stringify(spamResult)}
// //                     </p>
// //                   )}

// //                 </div>
// //               )}

// //             </>
// //           ) : (
// //             <>
// //               <h3>Coordinated Activity</h3>

// //               <p className="muted-text">
// //                 Coordinated Activity detection will be integrated separately.
// //               </p>
// //             </>
// //           )}

// //         </div>

// //       </section>

// //     </div>
// //   )
// // }


import { useState } from 'react'
import { Heart, Check } from 'lucide-react'

import {
  detectFakeFollowers,
  detectFakeLikes,
  detectFakeEngagement,
  detectSpamComment,
  detectCoordinatedActivity,
} from '../services/detectionService'

import { useResults } from '../context/ResultsContext'
import { summarize, levelFromScore } from '../utils/result'

const COLOR = {
  Low: '#10b981',
  Medium: '#f59e0b',
  High: '#ef4444',
}

const STATUS = {
  Low: 'Authentic',
  Medium: 'Suspicious',
  High: 'Fake',
}

export default function FakeEngagement() {
  const {
    history = [],
    logAnalysis,
    saveResult,
  } = useResults()

  // Fake Engagement states
  const [form, setForm] = useState({
    name: '',
    followers: '',
    following: '',
    likes: '',
    comments: '',
  })

  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [tab, setTab] = useState('spam')

  // Spam Comment states
  const [spamText, setSpamText] = useState('')
  const [spamResult, setSpamResult] = useState(null)
  const [spamLoading, setSpamLoading] = useState(false)
  const [spamError, setSpamError] = useState('')

  // Coordinated Activity states
  const [activities, setActivities] = useState([
    { account_id: '', timestamp: '', text: '' },
    { account_id: '', timestamp: '', text: '' },
    { account_id: '', timestamp: '', text: '' },
  ])

  const [timeWindow, setTimeWindow] = useState('5')
  const [coordResult, setCoordResult] = useState(null)
  const [coordLoading, setCoordLoading] = useState(false)
  const [coordError, setCoordError] = useState('')

  // Update form fields
  const updateField = (key, value) => {
    setForm((previous) => ({
      ...previous,
      [key]: value,
    }))
  }

  // Username autofill
  const handleNameChange = (e) => {
    const username = e.target.value

    setForm((previous) => ({
      ...previous,
      name: username,
    }))

    try {
      const savedData = JSON.parse(
        localStorage.getItem('accountsData') || '{}'
      )

      const normalized = username
        .trim()
        .replace(/^@/, '')
        .toLowerCase()

      const matchedKey = Object.keys(savedData).find(
        (key) =>
          String(key).trim().replace(/^@/, '').toLowerCase() === normalized
      )

      if (matchedKey) {
        const account = savedData[matchedKey]

        setForm((previous) => ({
          ...previous,
          name: username,
          followers: account.followers ?? '',
          following: account.following ?? '',
          likes: account.avg_likes ?? '',
          comments: account.avg_comments ?? '',
        }))
      } else {
        setForm((previous) => ({
          ...previous,
          name: username,
          followers: '',
          following: '',
          likes: '',
          comments: '',
        }))
      }
    } catch (err) {
      console.error('Account autofill error:', err)
    }
  }

  // Fake Engagement detection
  const handleAnalyze = async () => {
    setError('')
    setResult(null)

    const followers = Number(form.followers)
    const following = Number(form.following)
    const likes = Number(form.likes)
    const comments = Number(form.comments)

    if (
      [followers, following, likes, comments].some(
        (value) => !Number.isFinite(value) || value < 0
      ) ||
      form.followers === '' ||
      form.following === '' ||
      form.likes === '' ||
      form.comments === ''
    ) {
      setError('Please enter valid numbers (0 or more).')
      return
    }

    if (followers <= 0) {
      setError('Followers count must be greater than zero.')
      return
    }

    setLoading(true)

    try {
      const [
        followersResponse,
        likesResponse,
        engagementResponse,
      ] = await Promise.all([
        detectFakeFollowers({
          followers_count: followers,
          following_count: following,
        }),

        detectFakeLikes({
          followers_count: followers,
          likes_count: likes,
        }),

        detectFakeEngagement({
          followers_count: followers,
          likes_count: likes,
          comments_count: comments,
        }),
      ])

      const checks = [
        ['Fake Followers', summarize(followersResponse)],
        ['Fake Likes', summarize(likesResponse)],
        ['Fake Engagement', summarize(engagementResponse)],
      ]

      const risk =
        checks.reduce(
          (total, [, item]) =>
            total + (Number(item?.score) || 0),
          0
        ) / checks.length

      const authenticity = Math.max(
        0,
        Math.min(100, 100 - risk)
      )

      const engagementRate =
        ((likes + comments) / followers) * 100

      const level = levelFromScore(risk)

      const analysisResult = {
        checks,
        risk,
        authentic: authenticity,
        rate: engagementRate,
        raw: {
          followers: followersResponse,
          likes: likesResponse,
          engagement: engagementResponse,
        },
      }

      setResult(analysisResult)

      saveResult('fakeEngagement', engagementResponse)

      logAnalysis({
        account: form.name.trim() || 'Engagement check',
        kind: 'Engagement',
        score: risk,
        level,
        flagged: level !== 'Low',
        extra: {
          rate: engagementRate,
        },
      })
    } catch (err) {
      console.error('Engagement analysis failed:', err)

      setError(
        err?.message ||
        'Unable to analyze engagement. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  // Spam Comment detection
  const handleSpamAnalyze = async () => {
    setSpamError('')
    setSpamResult(null)

    const comment = spamText.trim()

    if (!comment) {
      setSpamError('Please enter a comment.')
      return
    }

    setSpamLoading(true)

    try {
      // IMPORTANT: Send object payload, not a plain string
      const response = await detectSpamComment({
        comment: comment,
      })

      setSpamResult(response)
    } catch (err) {
      console.error('Spam comment detection failed:', err)

      const detail = err?.response?.data?.detail

      setSpamError(
        typeof detail === 'string'
          ? detail
          : Array.isArray(detail)
            ? detail.map((item) => item.msg).join(', ')
            : err?.message ||
              'Unable to analyze comment. Please try again.'
      )
    } finally {
      setSpamLoading(false)
    }
  }

  // Update coordinated activity fields
  const updateActivity = (index, key, value) => {
    setActivities((previous) =>
      previous.map((item, i) =>
        i === index ? { ...item, [key]: value } : item
      )
    )
  }

  // Add activity
  const addActivity = () => {
    setActivities((previous) => [
      ...previous,
      { account_id: '', timestamp: '', text: '' },
    ])
  }

  // Remove activity
  const removeActivity = (index) => {
    setActivities((previous) =>
      previous.filter((_, i) => i !== index)
    )
  }

  // Coordinated Activity detection
  const handleCoordinatedAnalyze = async () => {
    setCoordError('')
    setCoordResult(null)

    const validActivities = activities.filter(
      (item) =>
        item.account_id.trim() &&
        item.timestamp &&
        item.text.trim()
    )

    if (validActivities.length < 2) {
      setCoordError(
        'Please enter at least 2 complete activities.'
      )
      return
    }

    const windowMinutes = Number(timeWindow)

    if (!Number.isFinite(windowMinutes) || windowMinutes <= 0) {
      setCoordError('Please enter a valid time window.')
      return
    }

    const invalidDate = validActivities.some(
      (item) => Number.isNaN(new Date(item.timestamp).getTime())
    )

    if (invalidDate) {
      setCoordError('Please enter valid activity dates and times.')
      return
    }

    setCoordLoading(true)

    try {
      const payload = {
        activities: validActivities.map((item) => ({
          account_id: item.account_id.trim(),
          timestamp: new Date(item.timestamp).toISOString(),
          text: item.text.trim(),
        })),
        time_window_minutes: windowMinutes,
      }

      const response = await detectCoordinatedActivity(payload)

      setCoordResult(response)
    } catch (err) {
      console.error(
        'Coordinated activity detection failed:',
        err
      )

      const detail = err?.response?.data?.detail

      setCoordError(
        typeof detail === 'string'
          ? detail
          : Array.isArray(detail)
            ? detail.map((item) => item.msg).join(', ')
            : err?.message ||
              'Unable to analyze coordinated activity.'
      )
    } finally {
      setCoordLoading(false)
    }
  }

  // Estimated counts
  const totalFollowers = Number(form.followers) || 0

  const realCount = Math.round(
    ((result?.authentic || 0) / 100) * totalFollowers
  )

  const fakeCount = Math.max(
    0,
    totalFollowers - realCount
  )

  // Recent analysis
  const rows = (
    Array.isArray(history) ? history : []
  )
    .filter((item) => item?.kind === 'Engagement')
    .slice(0, 5)

  // Insights
  const insights = result
    ? [
        `Engagement rate is ${result.rate.toFixed(1)}% of followers.`,

        ...result.checks
          .filter(
            ([, item]) =>
              item?.level && item.level !== 'Low'
          )
          .map(
            ([name, item]) =>
              `${name} risk is ${item.level}.`
          ),

        ...(result.checks.every(
          ([, item]) => item?.level === 'Low'
        )
          ? ['All engagement checks look authentic.']
          : []),
      ]
    : []

  // Spam result formatting
  const spamLabel = String(
    spamResult?.result?.predicted_label || ''
  ).toLowerCase()

  const isSpam = spamLabel === 'spam'

  const confidence = Number(
    spamResult?.result?.confidence
  )

  return (
    <div className="page-stack">

      {/* Main Form and Result */}
      <section className="dash-grid">

        <div className="panel">

          <div className="hero small-hero">
            <div className="hero-icon pink">
              <Heart size={30} />
            </div>

            <div>
              <h3>Fake Engagement</h3>
              <p>
                Analyze engagement quality on your posts.
              </p>
            </div>
          </div>

          <div className="form-grid">

            <label className="fld full">
              <span>Account / post name (optional)</span>

              <input
                type="text"
                value={form.name}
                onChange={handleNameChange}
                placeholder="Enter username to auto-fill..."
              />
            </label>

            {[
              ['followers', 'Followers'],
              ['following', 'Following'],
              ['likes', 'Likes (per post)'],
              ['comments', 'Comments (per post)'],
            ].map(([key, label]) => (
              <label className="fld" key={key}>
                <span>{label}</span>

                <input
                  type="number"
                  min="0"
                  value={form[key]}
                  onChange={(e) =>
                    updateField(key, e.target.value)
                  }
                  placeholder="0"
                />
              </label>
            ))}

          </div>

          {error && (
            <div className="form-error">
              {error}
            </div>
          )}

          <button
            className="primary-btn"
            onClick={handleAnalyze}
            disabled={loading}
          >
            {loading ? 'Analyzing...' : 'Analyze Now'}
          </button>

          <p className="muted-text">
            Rule-based ratio estimates from the backend.
            Account data can be entered manually or auto-filled.
          </p>

        </div>

        {/* Analysis Result */}
        <div className="panel">

          <div className="panel-heading">
            <div>
              <h3>Analysis Result</h3>
            </div>
          </div>

          {!result ? (
            <p className="muted-text center-text">
              Run an analysis to see the result.
            </p>
          ) : (

            <div className="risk-row">

              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                }}
              >

                <div
                  style={{
                    width: 140,
                    height: 140,
                    borderRadius: '50%',
                    background: `conic-gradient(
                      #10b981 ${result.authentic}%,
                      #ef4444 ${result.authentic}% 100%
                    )`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <div
                    style={{
                      width: 105,
                      height: 105,
                      borderRadius: '50%',
                      background: 'var(--panel, #fff)',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <strong>
                      {Math.round(result.authentic)}%
                    </strong>
                    <span>Authentic</span>
                  </div>
                </div>

                <div
                  style={{
                    textAlign: 'center',
                    marginTop: 10,
                    fontSize: 13,
                    color: '#94a3b8',
                  }}
                >
                  Est. Real:{' '}
                  <strong style={{ color: '#10b981' }}>
                    {realCount}
                  </strong>

                  {' | '}

                  Est. Fake:{' '}
                  <strong style={{ color: '#ef4444' }}>
                    {fakeCount}
                  </strong>
                </div>

              </div>

              <div className="legend wide">

                {result.checks.map(([name, item]) => {
                  const level = item?.level || 'Low'

                  return (
                    <div key={name}>
                      <span>
                        <i
                          style={{
                            background:
                              COLOR[level] || '#94a3b8',
                          }}
                        />
                        {name}
                      </span>

                      <strong>{level}</strong>
                    </div>
                  )
                })}

              </div>

            </div>
          )}

        </div>

      </section>

      {/* Recent Analysis and Insights */}
      <section className="dash-grid">

        <div className="panel">

          <div className="panel-heading">
            <div>
              <h3>Recent Analysis</h3>
            </div>
          </div>

          <div className="table-wrap">
            <table>

              <thead>
                <tr>
                  <th>Name</th>
                  <th>Engagement Rate</th>
                  <th>Authenticity</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>

                {rows.map((item, index) => {
                  const level = item.level || 'Low'
                  const rate = Number(item.extra?.rate) || 0
                  const score = Number(item.score) || 0

                  return (
                    <tr key={item.id || index}>
                      <td>{item.account || 'Unknown'}</td>
                      <td>{rate.toFixed(1)}%</td>
                      <td>{Math.round(100 - score)}%</td>
                      <td>
                        <span
                          className={`risk-badge ${
                            String(level).toLowerCase()
                          }`}
                        >
                          {STATUS[level] || 'Unknown'}
                        </span>
                      </td>
                    </tr>
                  )
                })}

                {rows.length === 0 && (
                  <tr>
                    <td colSpan="4" className="empty-row">
                      No analysis yet.
                    </td>
                  </tr>
                )}

              </tbody>

            </table>
          </div>

        </div>

        {/* Insights */}
        <div className="panel">

          <div className="panel-heading">
            <div>
              <h3>Insights</h3>
            </div>
          </div>

          <ul className="result-list">

            {insights.length === 0 && (
              <li>
                <span className="muted-text">
                  Insights appear after an analysis.
                </span>
              </li>
            )}

            {insights.map((item, index) => (
              <li key={index}>
                <span>
                  <Check size={14} />
                  {item}
                </span>
              </li>
            ))}

          </ul>

        </div>

      </section>

      {/* Spam Comment and Coordinated Activity */}
      <section className="panel">

        <div className="tabs">

          <button
            type="button"
            className={tab === 'spam' ? 'on' : ''}
            onClick={() => setTab('spam')}
          >
            Spam Comment
          </button>

          <button
            type="button"
            className={tab === 'coord' ? 'on' : ''}
            onClick={() => setTab('coord')}
          >
            Coordinated Activity
          </button>

        </div>

        <div style={{ padding: 20 }}>

          {tab === 'spam' ? (
            <>
              <h3>Spam Comment Detection</h3>

              <p className="muted-text">
                Enter a comment to check whether it is spam or genuine.
              </p>

              <label className="fld full">
                <span>Enter Comment</span>

                <textarea
                  value={spamText}
                  onChange={(e) => {
                    setSpamText(e.target.value)
                    setSpamResult(null)
                    setSpamError('')
                  }}
                  placeholder="Type a comment here..."
                  rows={4}
                  disabled={spamLoading}
                />
              </label>

              {spamError && (
                <div className="form-error">
                  {spamError}
                </div>
              )}

              <button
                type="button"
                className="primary-btn"
                onClick={handleSpamAnalyze}
                disabled={spamLoading}
              >
                {spamLoading ? 'Analyzing...' : 'Analyze Comment'}
              </button>

              {/* Spam Result */}
              {spamResult !== null && (
                <div
                  className="panel"
                  style={{
                    marginTop: 20,
                    padding: 20,
                    border: `1px solid ${
                      isSpam ? '#ef4444' : '#10b981'
                    }`,
                  }}
                >

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: 10,
                    }}
                  >
                    <h3>Spam Detection Result</h3>

                    <span
                      style={{
                        background: isSpam
                          ? 'rgba(239,68,68,0.12)'
                          : 'rgba(16,185,129,0.12)',
                        color: isSpam ? '#ef4444' : '#10b981',
                        padding: '7px 14px',
                        borderRadius: 20,
                        fontSize: 13,
                        fontWeight: 600,
                      }}
                    >
                      {isSpam ? 'Spam Detected' : 'Not Spam'}
                    </span>
                  </div>

                  {spamResult?.result ? (
                    <>
                      <div style={{ marginTop: 20 }}>

                        <h2
                          style={{
                            fontSize: 32,
                            color: isSpam ? '#ef4444' : '#10b981',
                            margin: 0,
                          }}
                        >
                          {Number.isFinite(confidence)
                            ? `${confidence.toFixed(2)}%`
                            : 'N/A'}
                        </h2>

                        <p className="muted-text">
                          Model Confidence
                        </p>

                      </div>

                      <div
                        style={{
                          display: 'grid',
                          gap: 12,
                          marginTop: 15,
                        }}
                      >
                        <div>
                          <strong>Prediction: </strong>
                          {spamLabel.toUpperCase()}
                        </div>

                        <div>
                          <strong>Analysis Type: </strong>
                          {spamResult.result.analysis_type || 'N/A'}
                        </div>

                        <div>
                          <strong>Message: </strong>
                          {spamResult.message || 'Analysis completed.'}
                        </div>
                      </div>
                    </>
                  ) : (
                    <p className="muted-text">
                      {typeof spamResult === 'string'
                        ? spamResult
                        : JSON.stringify(spamResult)}
                    </p>
                  )}

                </div>
              )}

            </>
          ) : (
            <>
              <h3>Coordinated Activity Detection</h3>

              <p className="muted-text">
                Check whether multiple accounts perform similar
                activities within a short time period.
              </p>

              <div className="form-grid">

                <label className="fld full">
                  <span>Time Window (Minutes)</span>

                  <input
                    type="number"
                    min="1"
                    value={timeWindow}
                    onChange={(e) => {
                      setTimeWindow(e.target.value)
                      setCoordResult(null)
                      setCoordError('')
                    }}
                  />
                </label>

                {activities.map((activity, index) => (
                  <div className="fld full" key={index}>

                    <h4>Activity {index + 1}</h4>

                    <label className="fld">
                      <span>Account ID / Username</span>

                      <input
                        type="text"
                        value={activity.account_id}
                        onChange={(e) =>
                          updateActivity(index, 'account_id', e.target.value)
                        }
                        placeholder="user101"
                      />
                    </label>

                    <label className="fld">
                      <span>Activity Date & Time</span>

                      <input
                        type="datetime-local"
                        value={activity.timestamp}
                        onChange={(e) =>
                          updateActivity(index, 'timestamp', e.target.value)
                        }
                      />
                    </label>

                    <label className="fld">
                      <span>Comment / Activity Text</span>

                      <textarea
                        rows={2}
                        value={activity.text}
                        onChange={(e) =>
                          updateActivity(index, 'text', e.target.value)
                        }
                        placeholder="Follow my account now"
                      />
                    </label>

                    {activities.length > 2 && (
                      <button
                        type="button"
                        className="primary-btn"
                        onClick={() => removeActivity(index)}
                      >
                        Remove Activity
                      </button>
                    )}

                  </div>
                ))}

              </div>

              <button
                type="button"
                className="primary-btn"
                onClick={addActivity}
              >
                + Add Activity
              </button>

              {coordError && (
                <div className="form-error">
                  {coordError}
                </div>
              )}

              <button
                type="button"
                className="primary-btn"
                onClick={handleCoordinatedAnalyze}
                disabled={coordLoading}
              >
                {coordLoading
                  ? 'Analyzing...'
                  : 'Analyze Coordinated Activity'}
              </button>

              {/* Coordinated Activity Result */}
              {coordResult?.result && (
                <div
                  className="panel"
                  style={{
                    marginTop: 20,
                    padding: 20,
                    border: `1px solid ${
                      coordResult.result.coordinated_activity_detected
                        ? '#ef4444'
                        : '#10b981'
                    }`,
                  }}
                >

                  <h3>Coordinated Activity Result</h3>

                  <h2
                    style={{
                      color:
                        coordResult.result.coordinated_activity_detected
                          ? '#ef4444'
                          : '#10b981',
                    }}
                  >
                    {coordResult.result.coordinated_activity_detected
                      ? 'Coordinated Activity Detected'
                      : 'No Coordinated Activity Detected'}
                  </h2>

                  <p>
                    <strong>Groups Found: </strong>
                    {coordResult.result.groups_found}
                  </p>

                  <p>
                    <strong>Analysis Type: </strong>
                    {coordResult.result.analysis_type || 'N/A'}
                  </p>

                  {coordResult.result.coordinated_groups?.map(
                    (group, index) => (
                      <div
                        key={index}
                        style={{ marginTop: 15 }}
                      >
                        <h4>Group {index + 1}</h4>

                        <p>
                          <strong>Accounts: </strong>
                          {group.accounts?.join(', ')}
                        </p>

                        <p>
                          <strong>Activity: </strong>
                          {group.activity_text}
                        </p>

                        <p>
                          <strong>Time Window: </strong>
                          {group.time_window_minutes} minutes
                        </p>
                      </div>
                    )
                  )}

                  <p className="muted-text" style={{ marginTop: 15 }}>
                    {coordResult.result.warning}
                  </p>

                </div>
              )}

            </>
          )}

        </div>

      </section>

    </div>
  )
}



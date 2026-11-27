
import { useState } from 'react'

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
} from 'recharts'

import {
  Search,
  Download,
  Save,
  AlertTriangle,
  UploadCloud,
  Check,
} from 'lucide-react'

import Gauge from '../components/charts/Gauge'
//import RiskAnalysis from './RiskAnalysis'

import {
  detectBot,
  detectFakeFollowers,
  detectFakeLikes,
  detectFakeEngagement,
  detectFakeAccount,
  analyzeRiskScore,
  createDetectionReport,
} from '../services/detectionService'

import { useResults } from '../context/ResultsContext'
import { IMAGE_TYPES, MAX_IMAGE_BYTES } from '../utils/constants'
import { summarize, findBool, levelFromScore } from '../utils/result'
import { formatCompact } from '../utils/formatters'

const COLOR = {
  Low: '#10b981',
  Medium: '#f59e0b',
  High: '#ef4444',
}

const INITIAL = {
  username: '',
  followers: '',
  following: '',
  posts: '',
  avg_likes: '',
  avg_comments: '',
  age_days: '',
  bio_length: '',
  favourites: '',
  verified: 0,
  has_location: 0,
  has_cover: 0,
}

const download = (name, obj) => {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(obj, null, 2)], {
      type: 'application/json',
    })
  )

  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()

  URL.revokeObjectURL(url)
}

const normalizeUsername = (value) => {
  return value
    .trim()
    .replace(/^https?:\/\/[^/]+\/?/i, '')
    .replace(/[?#].*$/, '')
    .replace(/^@+/, '')
    .replace(/\/$/, '')
}

const getSavedAccount = (username) => {
  try {
    const savedData = JSON.parse(
      localStorage.getItem('accountsData') || '{}'
    )

    const normalized = normalizeUsername(username).toLowerCase()

    const matchedKey = Object.keys(savedData).find(
      (key) =>
        normalizeUsername(key).toLowerCase() === normalized
    )

    return matchedKey ? savedData[matchedKey] : null
  } catch {
    return null
  }
}

export default function AccountAnalysis() {
  const { saveResult, addReport, logAnalysis } = useResults()

  const [f, setF] = useState(INITIAL)
  const [file, setFile] = useState(null)
  const [res, setRes] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState('')
  const [reportSaved, setReportSaved] = useState(false)

  const set = (k, v) => {
    setF((p) => ({ ...p, [k]: v }))
  }

  const n = (k) => Number(f[k])

  const handleUsernameChange = (value) => {
    const savedAccount = getSavedAccount(value)

    if (savedAccount) {
      setF({
        ...INITIAL,
        username: value,
        followers: String(savedAccount.followers ?? ''),
        following: String(savedAccount.following ?? ''),
        posts: String(savedAccount.posts ?? ''),
        age_days: String(savedAccount.age_days ?? ''),
        bio_length: String(savedAccount.bio_length ?? ''),
        favourites: String(savedAccount.favourites ?? ''),
        avg_likes: String(savedAccount.avg_likes ?? ''),
        avg_comments: String(savedAccount.avg_comments ?? ''),
        has_cover: Number(savedAccount.has_cover ?? 0),
        has_location: Number(savedAccount.has_location ?? 0),
        verified: Number(savedAccount.verified ?? 0),
      })

      setSaved(`Previous data loaded for ${savedAccount.username}.`)
      setError('')
    } else {
      setF({
        ...INITIAL,
        username: value,
      })

      setSaved('')
    }

    setRes(null)
    setReportSaved(false)
  }

  const pickFile = (e) => {
    const x = e.target.files?.[0]

    if (!x) return

    if (!IMAGE_TYPES.includes(x.type)) {
      return setError('Only JPG, PNG or WEBP images are allowed.')
    }

    if (x.size > MAX_IMAGE_BYTES) {
      return setError('Image is larger than 5 MB.')
    }

    setError('')
    setFile(x)
  }

  const reportPayload = (r) => ({
    account_id: r.user,

    detection_results: {
      bot_detection: {
        is_bot:
          findBool(r.bot, /is_bot|^bot$/i) ??
          (r.sBot.score ?? 0) >= 50,

        risk_level: r.sBot.level || 'Low',
        bot_probability: Math.round(r.sBot.score ?? 0),
      },

      spam_detection: {
        spam_detected: false,
      },

      fake_followers: {
        risk_level: r.sFol.level || 'Low',
        risk_score: Math.round(r.sFol.score ?? 0),
      },

      fake_likes: {
        risk_level: r.sLik.level || 'Low',
        risk_score: Math.round(r.sLik.score ?? 0),
      },

      fake_engagement: {
        risk_level: r.sEng.level || 'Low',
        risk_score: Math.round(r.sEng.score ?? 0),
      },

      coordination: {
        coordinated_activity_detected: false,
      },

      risk_analysis: {
        risk_score: Number(r.score ?? 0),
        risk_classification: `${r.level || 'Low'} Risk`,
        risk_level: r.level || 'Low',
      },
    },

    risk_analysis: {
      risk_score: Number(r.score ?? 0),
      risk_classification: `${r.level || 'Low'} Risk`,
      risk_level: r.level || 'Low',
    },

    risk_score: Number(r.score ?? 0),
    risk_classification: `${r.level || 'Low'} Risk`,
  })

  // Run Account Analysis
  const run = async () => {
    setError('')
    setSaved('')
    setReportSaved(false)
    setRes(null)

    const user = normalizeUsername(f.username)

    if (!user) {
      return setError('Enter a username or profile link.')
    }

    const nums = [
      'followers',
      'following',
      'posts',
      'avg_likes',
      'avg_comments',
      'age_days',
      'bio_length',
      'favourites',
    ]

    if (
      nums.some(
        (k) =>
          f[k] === '' ||
          Number.isNaN(n(k)) ||
          n(k) < 0
      )
    ) {
      return setError(
        'All number fields must be valid (0 or more).'
      )
    }

    const digits = (user.match(/\d/g) || []).length

    setLoading(true)

    try {
      const jobs = await Promise.allSettled([
        detectBot({
          has_custom_cover_image: Number(f.has_cover),
          description_length: n('bio_length'),
          favourites_count: n('favourites'),
          followers_count: n('followers'),
          friends_count: n('following'),

          followers_to_friends_ratio:
            n('following') > 0
              ? Number(
                  (n('followers') / n('following')).toFixed(4)
                )
              : 0,

          has_location: Number(f.has_location),
          username_digit_count: digits,
          username_length: user.replace('@', '').length,
          statuses_count: n('posts'),
          is_verified: Number(f.verified),
          account_age_days: n('age_days'),
        }),

        detectFakeFollowers({
          followers_count: n('followers'),
          following_count: n('following'),
        }),

        detectFakeLikes({
          followers_count: n('followers'),
          likes_count: n('avg_likes'),
        }),

        detectFakeEngagement({
          followers_count: n('followers'),
          likes_count: n('avg_likes'),
          comments_count: n('avg_comments'),
        }),

        file
          ? detectFakeAccount(file)
          : Promise.resolve(null),
      ])

      const [bot, fol, lik, eng, img] = jobs.map(
        (j) =>
          j.status === 'fulfilled'
            ? j.value
            : null
      )

      const failed = jobs
        .filter((j) => j.status === 'rejected')
        .map(
          (j) =>
            j.reason?.message || 'Detection failed'
        )

      if (!bot && !fol && !lik && !eng) {
        throw new Error(
          failed[0] || 'All detection calls failed.'
        )
      }

      const sBot = summarize(bot)
      const sFol = summarize(fol)
      const sLik = summarize(lik)
      const sEng = summarize(eng)
      const sImg = summarize(img)
      // Save individual detector results
if (bot) saveResult('bot', bot)
if (fol) saveResult('fakeFollowers', fol)
if (lik) saveResult('fakeLikes', lik)
if (eng) saveResult('fakeEngagement', eng)
if (img) saveResult('fakeAccount', img)

      const risk = await analyzeRiskScore({
        bot_probability: Math.round(sBot.score ?? 0),
        fake_account_probability: Math.round(sImg.score ?? 0),
        fake_followers_risk: sFol.level || 'Low',
        fake_likes_risk: sLik.level || 'Low',
        fake_engagement_risk: sEng.level || 'Low',
        spam_detected: false,
        coordinated_activity_detected: false,
        network_risk: 'Low',
      })

      const sRisk = summarize(risk)

      const score = Math.round(
        sRisk.score ??
          Math.max(
            sBot.score ?? 0,
            sFol.score ?? 0,
            sLik.score ?? 0,
            sEng.score ?? 0,
            sImg.score ?? 0
          )
      )

      const level = sRisk.level || levelFromScore(score)

      const next = {
        user,
        bot,
        fol,
        lik,
        eng,
        img,
        risk,
        sBot,
        sFol,
        sLik,
        sEng,
        sImg,
        sRisk,
        score,
        level,
        failed,
        input: { ...f },
      }

      setRes(next)

      // Save account data for future autofill
      const savedData = JSON.parse(
        localStorage.getItem('accountsData') || '{}'
      )

      savedData[user] = {
        username: user,
        followers: Number(f.followers),
        following: Number(f.following),
        posts: Number(f.posts),
        age_days: Number(f.age_days),
        bio_length: Number(f.bio_length),
        favourites: Number(f.favourites),
        avg_likes: Number(f.avg_likes),
        avg_comments: Number(f.avg_comments),
        has_cover: Number(f.has_cover),
        has_location: Number(f.has_location),
        verified: Number(f.verified),
      }

      localStorage.setItem(
        'accountsData',
        JSON.stringify(savedData)
      )

      saveResult('risk', risk)

      logAnalysis({
        account: user,
        kind: 'Account',
        score,
        level,
        flagged: level !== 'Low',

        extra: {
          followers: n('followers'),
          following: n('following'),
          posts: n('posts'),
          botScore: sBot.score ?? 0,
          followerRisk: sFol.level,
          likesRisk: sLik.level,
          engagementRisk: sEng.level,
        },
      })

      // Automatically save report to backend
      try {
        const payload = reportPayload(next)

        console.log('REPORT PAYLOAD:', payload)

        const reportResponse =
          await createDetectionReport(payload)

        console.log('REPORT API SUCCESS:', reportResponse)

        addReport(
          payload,
          reportResponse,
          'Full Analysis'
        )

        setReportSaved(true)
        setSaved('Analysis completed and report saved successfully.')

      } catch (reportError) {
        console.error('REPORT API ERROR:', reportError)

        setReportSaved(false)

        setSaved(
          'Analysis completed, but report could not be saved. You can retry using Save.'
        )
      }

    } catch (e) {
      console.error('ACCOUNT ANALYSIS ERROR:', e)

      setRes(null)
      setError(e.message || 'Analysis failed.')

    } finally {
      setLoading(false)
    }
  }

  // Manually save report
  const save = async () => {
    if (!res || loading) return

    if (reportSaved) {
      setSaved('Report is already saved successfully.')
      return
    }

    setError('')
    setSaved('Saving report...')

    try {
      const payload = reportPayload(res)

      console.log('MANUAL SAVE PAYLOAD:', payload)

      const data = await createDetectionReport(payload)

      console.log('MANUAL SAVE SUCCESS:', data)

      addReport(payload, data, 'Full Analysis')

      setReportSaved(true)
      setSaved('Report saved successfully. See the Reports page.')

    } catch (e) {
      console.error('MANUAL SAVE ERROR:', e)

      setReportSaved(false)
      setSaved(`Failed to save report: ${e.message}`)

    }
  }

  const bars = res
    ? [
        {
          name: 'Bot',
          v: Math.round(res.sBot.score ?? 0),
          c: COLOR[res.sBot.level],
        },
        {
          name: 'Followers',
          v: Math.round(res.sFol.score ?? 0),
          c: COLOR[res.sFol.level],
        },
        {
          name: 'Likes',
          v: Math.round(res.sLik.score ?? 0),
          c: COLOR[res.sLik.level],
        },
        {
          name: 'Engagement',
          v: Math.round(res.sEng.score ?? 0),
          c: COLOR[res.sEng.level],
        },
        ...(res.img
          ? [
              {
                name: 'Image',
                v: Math.round(res.sImg.score ?? 0),
                c: COLOR[res.sImg.level],
              },
            ]
          : []),
      ]
    : []

  const ageYears = res
    ? (Number(res.input.age_days) / 365).toFixed(1)
    : 0

  return (
    <div className="page-stack">
      <section className="panel">
        <label className="fld">
          <span>Enter Username / Profile Link</span>
        </label>

        <div className="search-row">
          <div className="search-input">
            <Search size={16} />

            <input
              placeholder="@tech_world_24"
              value={f.username}
              onChange={(e) =>
                handleUsernameChange(e.target.value)
              }
              onKeyDown={(e) =>
                e.key === 'Enter' && run()
              }
            />
          </div>

          <button
            className="primary-btn small"
            onClick={run}
            disabled={loading}
          >
            {loading ? 'Analyzing...' : 'Analyze Account'}
          </button>
        </div>

        {saved && (
          <div className="info-line">
            {saved}
          </div>
        )}

        <div className="form-grid four">
          {[
            ['followers', 'Followers'],
            ['following', 'Following'],
            ['posts', 'Posts'],
            ['age_days', 'Account age (days)'],
            ['avg_likes', 'Avg likes / post'],
            ['avg_comments', 'Avg comments / post'],
            ['bio_length', 'Bio length'],
            ['favourites', 'Favourites count'],
          ].map(([k, l]) => (
            <label className="fld" key={k}>
              <span>{l}</span>

              <input
                type="number"
                min="0"
                placeholder="0"
                value={f[k]}
                onChange={(e) => set(k, e.target.value)}
              />
            </label>
          ))}

          {[
            ['verified', 'Verified'],
            ['has_location', 'Has location'],
            ['has_cover', 'Has cover image'],
          ].map(([k, l]) => (
            <label className="fld" key={k}>
              <span>{l}</span>

              <select
                value={f[k]}
                onChange={(e) =>
                  set(k, Number(e.target.value))
                }
              >
                <option value={1}>Yes</option>
                <option value={0}>No</option>
              </select>
            </label>
          ))}

          <label className="fld">
            <span>Profile image (optional)</span>

            <span className="file-btn">
              <UploadCloud size={15} />

              {file ? file.name : 'Choose image'}

              <input
                type="file"
                accept=".jpg,.jpeg,.png,.webp"
                hidden
                onChange={pickFile}
              />
            </span>
          </label>
        </div>

        {error && (
          <div className="form-error">
            {error}
          </div>
        )}
      </section>

      {res && (
        <>
          {res.failed.length > 0 && (
            <div className="info-line">
              Some checks failed and were skipped:{' '}
              {res.failed.join(' | ')}
            </div>
          )}

          <section className="acc-grid">
            <div className="panel profile-card">
              <div className="avatar-lg">
                {res.user.replace('@', '')[0]?.toUpperCase()}
              </div>

              <h3>{res.user}</h3>

              <span className="tag">
                {res.input.verified
                  ? 'Verified Account'
                  : 'Public Account'}
              </span>

              <ul className="kv-list">
                <li>
                  <span>Followers</span>
                  <b>{formatCompact(Number(res.input.followers))}</b>
                </li>

                <li>
                  <span>Following</span>
                  <b>{formatCompact(Number(res.input.following))}</b>
                </li>

                <li>
                  <span>Posts</span>
                  <b>{formatCompact(Number(res.input.posts))}</b>
                </li>

                <li>
                  <span>Account Age</span>
                  <b>{ageYears} Years</b>
                </li>

                <li>
                  <span>Location</span>
                  <b>
                    {res.input.has_location ? 'Provided' : 'Not set'}
                  </b>
                </li>
              </ul>
            </div>

            <div className="panel gauge-card">
              <Gauge value={res.score} level={res.level} />

              {res.level !== 'Low' && (
                <div className="alert-line">
                  <AlertTriangle size={14} />
                  This account shows signs of suspicious activity.
                </div>
              )}
            </div>

            <div className="panel">
              {[
                ['Bot Probability', res.sBot],
                ['Fake Followers', res.sFol],
                ['Fake Engagement', res.sEng],
              ].map(([l, s]) => (
                <div className="bar-row" key={l}>
                  <div>
                    <span>{l}</span>
                    <b>{Math.round(s.score ?? 0)}%</b>
                  </div>

                  <div className="bar">
                    <i
                      style={{
                        width: `${s.score ?? 0}%`,
                        background: COLOR[s.level] || '#3b82f6',
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="dash-grid">
            <div className="panel">
              <div className="panel-heading">
                <div>
                  <h3>Detection Results</h3>
                </div>
              </div>

              <ul className="result-list">
                {[
                  ['Bot Detection', res.sBot],
                  ['Fake Followers', res.sFol],
                  ['Fake Likes', res.sLik],
                  ['Fake Engagement', res.sEng],
                  ...(res.img
                    ? [['Fake Profile Image', res.sImg]]
                    : []),
                ].map(([l, s]) => (
                  <li key={l}>
                    <span>
                      <Check size={14} />
                      {l}
                    </span>

                    <span
                      className={`risk-badge ${(s.level || 'Low').toLowerCase()}`}
                    >
                      {s.level || '-'}
                    </span>
                  </li>
                ))}
              </ul>

              <p className="muted-text">
  Note: Spam detection, coordinated activity, and network analysis are
  separate modules and have not been performed as part of this account
  analysis. These checks are not included in the current risk assessment.
</p>
            </div>

            <div className="panel">
              <div className="panel-heading">
                <div>
                  <h3>Analysis Summary</h3>
                </div>

                <div className="row-gap">
                  <button
                    className="view-all"
                    onClick={() =>
                      download(`analysis-${res.user}.json`, {
                        account: res.user,
                        input: res.input,
                        bot: res.bot,
                        fake_followers: res.fol,
                        fake_likes: res.lik,
                        fake_engagement: res.eng,
                        fake_account: res.img,
                        risk: res.risk,
                        combined_risk_score: res.score,
                        risk_classification: res.level,
                      })
                    }
                  >
                    <Download size={13} />
                    Download Report
                  </button>

                  <button
                    className="primary-btn small"
                    onClick={save}
                    disabled={reportSaved || loading}
                  >
                    <Save size={13} />
                    {reportSaved ? 'Saved' : 'Save'}
                  </button>
                </div>
              </div>

              {saved && (
                <p className="ok-line">
                  {saved}
                </p>
              )}

              <div className="mini-stats">
                <div>
                  <span>Account Age</span>
                  <strong>{ageYears} Years</strong>
                </div>

                <div>
                  <span>Total Followers</span>
                  <strong>
                    {formatCompact(Number(res.input.followers))}
                  </strong>
                </div>

                <div>
                  <span>Risk Level</span>
                  <strong className={`txt-${res.level.toLowerCase()}`}>
                    {res.level}
                  </strong>
                </div>
              </div>

              <div className="chart-area short">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={bars}
                    margin={{
                      top: 8,
                      right: 8,
                      left: -24,
                      bottom: 0,
                    }}
                  >
                    <XAxis
                      dataKey="name"
                      stroke="#8d98c4"
                      tickLine={false}
                      axisLine={false}
                      fontSize={11}
                    />

                    <YAxis
                      domain={[0, 100]}
                      stroke="#8d98c4"
                      tickLine={false}
                      axisLine={false}
                      fontSize={11}
                    />

                    <Tooltip
                      contentStyle={{
                        background: '#0d1638',
                        border: '1px solid #223067',
                        borderRadius: 8,
                      }}
                    />

                    <Bar
                      dataKey="v"
                      name="Risk %"
                      radius={[5, 5, 0, 0]}
                    >
                      {bars.map((b) => (
                        <Cell
                          key={b.name}
                          fill={b.c || '#3b82f6'}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </section>
        </>
      )}

   
    </div>
  )
}

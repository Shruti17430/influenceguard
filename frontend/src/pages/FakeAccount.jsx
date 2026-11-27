import { useState, useEffect } from 'react'
import { UploadCloud } from 'lucide-react'
import MethodTag from '../components/common/MethodTag'
import ResultView from '../components/common/ResultView'
import { detectFakeAccount } from '../services/detectionService'
import { useResults } from '../context/ResultsContext'
import { IMAGE_TYPES, MAX_IMAGE_BYTES } from '../utils/constants'

export default function FakeAccount() {
  const { saveResult } = useResults()
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState('')
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview])

  const pick = (e) => {
    const f = e.target.files?.[0]
    setResult(null); setError('')
    if (!f) return
    if (!IMAGE_TYPES.includes(f.type)) return setError('Only JPG, JPEG, PNG or WEBP images are allowed.')
    if (f.size > MAX_IMAGE_BYTES) return setError('Image is larger than 5 MB.')
    setFile(f)
    setPreview(URL.createObjectURL(f))
  }

  const run = async () => {
    if (!file) return setError('Choose a profile image first.')
    setLoading(true); setError('')
    try {
      const data = await detectFakeAccount(file)
      setResult(data)
      saveResult('fakeAccount', data)
    } catch (e) {
      setResult(null); setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="panel detector">
      <div className="panel-heading">
        <div><h3>Fake Account - Profile Image Detection</h3><p>Upload a profile picture (JPG, PNG, WEBP - max 5 MB).</p></div>
        <MethodTag type="model" />
      </div>
      <div className="info-line">This model classifies the profile image only. It does not prove that the whole account is fake.</div>

      <label className="upload-box">
        <UploadCloud size={28} />
        <span>{file ? file.name : 'Click to choose an image'}</span>
        <input type="file" accept=".jpg,.jpeg,.png,.webp" onChange={pick} hidden />
      </label>
      {preview && <img className="preview" src={preview} alt="Selected profile" />}

      {error && <div className="form-error">{error}</div>}
      <button className="primary-btn" onClick={run} disabled={loading || !file}>{loading ? 'Analyzing...' : 'Analyze Image'}</button>
      {result && <ResultView data={result} method="model" />}
    </div>
  )
}
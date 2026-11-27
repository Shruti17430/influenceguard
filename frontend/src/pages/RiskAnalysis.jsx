import DetectorForm from '../components/detectors/DetectorForm'
import { analyzeRiskScore } from '../services/detectionService'
import { useResults } from '../context/ResultsContext'

const LEVELS = ['Low', 'Medium', 'High'].map((v) => ({ value: v, label: v }))
const YES_NO = [{ value: true, label: 'Yes' }, { value: false, label: 'No' }]

export default function RiskAnalysis() {
  const { saveResult } = useResults()
  return (
    <DetectorForm
      title="Combined Risk Analysis"
      subtitle="Combine the results of the individual detectors into one risk score and classification."
      method="aggregate"
      note="Pre-filled with sample demo values. Enter the real results from the other detection pages."
      fields={[
        { name: 'bot_probability', label: 'Bot probability (0-100)', type: 'number', max: 100 },
        { name: 'fake_account_probability', label: 'Fake account probability (0-100)', type: 'number', max: 100 },
        { name: 'fake_followers_risk', label: 'Fake followers risk', type: 'select', options: LEVELS },
        { name: 'fake_likes_risk', label: 'Fake likes risk', type: 'select', options: LEVELS },
        { name: 'fake_engagement_risk', label: 'Fake engagement risk', type: 'select', options: LEVELS },
        { name: 'spam_detected', label: 'Spam detected', type: 'select', options: YES_NO },
        { name: 'coordinated_activity_detected', label: 'Coordinated activity detected', type: 'select', options: YES_NO },
        { name: 'network_risk', label: 'Network risk', type: 'select', options: LEVELS },
      ]}
      initial={{
        bot_probability: 80, fake_account_probability: 70, fake_followers_risk: 'High', fake_likes_risk: 'Medium',
        fake_engagement_risk: 'High', spam_detected: true, coordinated_activity_detected: true, network_risk: 'High',
      }}
      call={analyzeRiskScore}
      onResult={(d) => saveResult('risk', d)}
      submitLabel="Calculate Risk"
    />
  )
}
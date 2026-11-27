// import DetectorForm from '../components/detectors/DetectorForm'
// import { detectFakeFollowers, detectFakeLikes, detectFakeEngagement } from '../services/detectionService'
// import { useResults } from '../context/ResultsContext'

// export default function EngagementAnalysis() {
//   const { saveResult } = useResults()
//   return (
//     <>
//       <div className="info-line standalone">All three checks below are rule-based ratio estimates. Defaults are sample demo values.</div>

//       <DetectorForm
//         title="Fake Followers"
//         subtitle="Based on followers-to-following ratio"
//         method="rule"
//         fields={[
//           { name: 'followers_count', label: 'Followers count', type: 'number' },
//           { name: 'following_count', label: 'Following count', type: 'number' },
//         ]}
//         initial={{ username: '', followers_count: 1000, following_count: 2000 }} // <-- Username added
//         call={detectFakeFollowers}
//         onResult={(d) => saveResult('fakeFollowers', d)}
//       />

//       <DetectorForm
//         title="Fake Likes"
//         subtitle="Based on likes-to-followers ratio"
//         method="rule"
//         fields={[
//           { name: 'followers_count', label: 'Followers count', type: 'number' },
//           { name: 'likes_count', label: 'Likes count', type: 'number' },
//         ]}
//         initial={{ username: '', followers_count: 1000, likes_count: 600 }} // <-- Username added
//         call={detectFakeLikes}
//         onResult={(d) => saveResult('fakeLikes', d)}
//       />

//       <DetectorForm
//         title="Fake Engagement"
//         subtitle="Based on overall engagement ratio"
//         method="rule"
//         fields={[
//           { name: 'followers_count', label: 'Followers count', type: 'number' },
//           { name: 'likes_count', label: 'Likes count', type: 'number' },
//           { name: 'comments_count', label: 'Comments count', type: 'number' },
//         ]}
//         initial={{ username: '', followers_count: 1000, likes_count: 300, comments_count: 100 }} // <-- Username added
//         call={detectFakeEngagement}
//         onResult={(d) => saveResult('fakeEngagement', d)}
//       />
//     </>
//   )
// }




import DetectorForm from '../components/detectors/DetectorForm'
import {
  detectFakeFollowers,
  detectFakeLikes,
  detectFakeEngagement,
} from '../services/detectionService'
import { useResults } from '../context/ResultsContext'

export default function EngagementAnalysis() {
  const { saveResult } = useResults()

  return (
    <>
      <div className="info-line standalone">
        All three checks below are rule-based ratio estimates. Defaults are sample demo values.
      </div>

      <DetectorForm
        title="Fake Followers"
        subtitle="Based on followers-to-following ratio"
        method="rule"
        fields={[
          { name: 'followers_count', label: 'Followers count', type: 'number' },
          { name: 'following_count', label: 'Following count', type: 'number' },
        ]}
        initial={{
          username: '',
          followers_count: '',
          following_count: '',
        }}
        call={detectFakeFollowers}
        onResult={(d) => saveResult('fakeFollowers', d)}
      />

      <DetectorForm
        title="Fake Likes"
        subtitle="Based on likes-to-followers ratio"
        method="rule"
        fields={[
          { name: 'followers_count', label: 'Followers count', type: 'number' },
          { name: 'likes_count', label: 'Likes count', type: 'number' },
        ]}
        initial={{
          username: '',
          followers_count: '',
          likes_count: '',
        }}
        call={detectFakeLikes}
        onResult={(d) => saveResult('fakeLikes', d)}
      />

      <DetectorForm
        title="Fake Engagement"
        subtitle="Based on overall engagement ratio"
        method="rule"
        fields={[
          { name: 'followers_count', label: 'Followers count', type: 'number' },
          { name: 'likes_count', label: 'Likes count', type: 'number' },
          { name: 'comments_count', label: 'Comments count', type: 'number' },
        ]}
        initial={{
          username: '',
          followers_count: '',
          likes_count: '',
          comments_count: '',
        }}
        call={detectFakeEngagement}
        onResult={(d) => saveResult('fakeEngagement', d)}
      />
    </>
  )
}

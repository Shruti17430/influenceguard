
import DetectorForm from '../components/detectors/DetectorForm'
import { detectSpamComment } from '../services/detectionService'

const FIELDS = [
  {
    name: 'comment',
    label: 'Comment',
    type: 'textarea',
    placeholder: 'Paste a comment here...',
  },
]

export default function CommentAnalysis() {
  return (
    <div className="panel">
      <DetectorForm
        title="Spam Comment Detection"
        subtitle="Paste a comment. The pretrained model classifies it as spam or non-spam."
        fields={FIELDS}
        initial={{ comment: '' }}
        call={detectSpamComment}
        submitLabel="Analyze Comment"
      />
    </div>
  )
}


// import { useState } from 'react'
// import { MessageSquare } from 'lucide-react'
// import DetectorForm from '../components/detectors/DetectorForm'
// import { detectSpamComment } from '../services/detectionService'

// const FIELDS = [
//   { name: 'comment', label: 'Comment', type: 'textarea', placeholder: 'Paste a comment here...' },
// ]

// export default function CommentAnalysis() {
//   const [res, setRes] = useState(null)

//   return (
//     <div className="panel">
//       <DetectorForm
//         title="Spam Comment Detection"
//         subtitle="Paste a comment. The pretrained model classifies it as spam or non-spam."
//         fields={FIELDS}
//         call={detectSpamComment}
//         onResult={setRes}
//         submitLabel="Analyze Comment"
//         // 🔥 method aur note props hata diye gaye hain, isliye purple tag nahi aayega
//       />
//     </div>
//   )
// }
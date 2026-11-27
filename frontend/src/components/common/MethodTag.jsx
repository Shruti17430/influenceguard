// The guide asks to keep rule-based estimates and pretrained-model predictions visibly separate.
const TEXT = {
  model: 'Pretrained model prediction',
  rule: 'Rule-based estimate',
  aggregate: 'Combined / aggregated result',
  stored: 'Saved to database',
}

export default function MethodTag({ type = 'rule' }) {
  return <span className={`method-tag ${type}`}>{TEXT[type]}</span>
}
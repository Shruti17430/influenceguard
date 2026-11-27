import { Users, Bot, Activity, AlertTriangle, Heart, MessageSquare, Share2, TrendingUp, TrendingDown } from 'lucide-react'

const ICONS = { users: Users, bot: Bot, activity: Activity, alert: AlertTriangle, heart: Heart, message: MessageSquare, share: Share2 }

export default function StatCard({ title, value, change, icon = 'activity', color = 'blue', trend = 'up' }) {
  const Icon = ICONS[icon] || Activity
  return (
    <div className="stat-card">
      <div className="stat-top">
        <span>{title}</span>
        <div className={`stat-icon ${color}`}><Icon size={20} /></div>
      </div>
      <h3>{value}</h3>
      {change && (
        <div className={`stat-change ${trend === 'down' ? 'positive' : 'negative'}`}>
          {trend === 'down' ? <TrendingDown size={15} /> : <TrendingUp size={15} />}
          {change}
          <span>vs last week</span>
        </div>
      )}
    </div>
  )
}

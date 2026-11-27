
import { useEffect, useState, useCallback } from 'react'
import {
  Menu,
  Bell,
  Check,
  CheckCheck,
  Trash2,
  X,
  RefreshCw,
  ShieldCheck,
  AlertTriangle,
  ShieldAlert,
  CircleAlert,
} from 'lucide-react'

import { getDashboardSummary } from '../../services/detectionService'

import {
  getNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  deleteNotification,
} from '../../services/notificationService'

// Notification type and risk indicator
const getNotificationStyle = (item) => {
  const type = (item.type || '').toLowerCase()
  const risk = (item.risk_level || '').toLowerCase()

  if (type === 'high_risk' || risk.includes('high')) {
    return {
      label: 'High Risk',
      className: 'high',
      Icon: ShieldAlert,
    }
  }

  if (type === 'medium_risk' || risk.includes('medium')) {
    return {
      label: 'Medium Risk',
      className: 'medium',
      Icon: AlertTriangle,
    }
  }

  if (type === 'analysis_failed') {
    return {
      label: 'Analysis Failed',
      className: 'failed',
      Icon: CircleAlert,
    }
  }

  if (type === 'analysis_completed') {
    return {
      label: item.risk_level || 'Analysis Completed',
      className: 'success',
      Icon: ShieldCheck,
    }
  }

  return {
    label: item.risk_level || 'Notification',
    className: 'default',
    Icon: Bell,
  }
}

export default function Navbar({ title, subtitle, onMenuClick }) {
  const [online, setOnline] = useState(null)

  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)

  const [showNotifications, setShowNotifications] = useState(false)
  const [loadingNotifications, setLoadingNotifications] = useState(false)
  const [notificationError, setNotificationError] = useState('')

  // Backend status check
  useEffect(() => {
    let alive = true

    const ping = () => {
      getDashboardSummary()
        .then(() => {
          if (alive) setOnline(true)
        })
        .catch(() => {
          if (alive) setOnline(false)
        })
    }

    ping()

    const timer = setInterval(ping, 30000)

    return () => {
      alive = false
      clearInterval(timer)
    }
  }, [])

  // Fetch notifications
  const fetchNotifications = useCallback(async () => {
    setLoadingNotifications(true)
    setNotificationError('')

    try {
      const response = await getNotifications()

      const items = Array.isArray(response?.notifications)
        ? response.notifications
        : Array.isArray(response?.items)
          ? response.items
          : Array.isArray(response?.results)
            ? response.results
            : Array.isArray(response)
              ? response
              : []

      setNotifications(items)

      const unread =
        response?.unread_count ??
        items.filter((item) => !item.is_read).length

      setUnreadCount(Number(unread) || 0)
    } catch (error) {
      setNotificationError(
        error.message || 'Unable to load notifications'
      )
    } finally {
      setLoadingNotifications(false)
    }
  }, [])

  // Initial load and automatic refresh
  useEffect(() => {
    fetchNotifications()

    const timer = setInterval(fetchNotifications, 30000)

    return () => clearInterval(timer)
  }, [fetchNotifications])

  // Notification bell
  const handleBellClick = () => {
    const nextState = !showNotifications

    setShowNotifications(nextState)

    if (nextState) {
      fetchNotifications()
    }
  }

  // Mark one notification as read
  const handleMarkRead = async (id) => {
    try {
      await markNotificationAsRead(id)
      await fetchNotifications()
    } catch (error) {
      setNotificationError(
        error.message || 'Unable to mark notification as read'
      )
    }
  }

  // Mark all notifications as read
  const handleMarkAllRead = async () => {
    try {
      await markAllNotificationsAsRead()
      await fetchNotifications()
    } catch (error) {
      setNotificationError(
        error.message || 'Unable to mark all notifications as read'
      )
    }
  }

  // Delete notification
  const handleDelete = async (id) => {
    try {
      await deleteNotification(id)
      await fetchNotifications()
    } catch (error) {
      setNotificationError(
        error.message || 'Unable to delete notification'
      )
    }
  }

  // Format date and time
  const formatDate = (date) => {
    if (!date) return ''

    const parsedDate = new Date(date)

    if (Number.isNaN(parsedDate.getTime())) return ''

    return parsedDate.toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button
          type="button"
          className="mobile-menu"
          onClick={onMenuClick}
          aria-label="Open menu"
        >
          <Menu size={22} />
        </button>

        <div>
          <h1>{title}</h1>
          <p>{subtitle}</p>
        </div>
      </div>

      <div className="topbar-actions">
        <span className={`sys-pill ${online === false ? 'off' : ''}`}>
          <i />
          {online === null
            ? 'Checking...'
            : online
              ? 'System Online'
              : 'Backend Offline'}
        </span>

        {/* Notification Bell */}
        <div className="notification-wrapper">
          <button
            type="button"
            className="bell"
            title="Notifications"
            aria-label={`Notifications, ${unreadCount} unread`}
            aria-expanded={showNotifications}
            onClick={handleBellClick}
          >
            <Bell size={18} />

            {unreadCount > 0 && (
              <span className="notification-count">
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </button>

          {/* Notification Dropdown */}
          {showNotifications && (
            <div className="notification-dropdown">

              {/* Header */}
              <div className="notification-header">
                <div>
                  <h3>Notifications</h3>
                  <span>{unreadCount} unread</span>
                </div>

                <div className="notification-header-actions">
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      title="Mark all as read"
                      onClick={handleMarkAllRead}
                    >
                      <CheckCheck size={17} />
                    </button>
                  )}

                  <button
                    type="button"
                    title="Refresh notifications"
                    onClick={fetchNotifications}
                  >
                    <RefreshCw
                      size={16}
                      className={loadingNotifications ? 'spin' : ''}
                    />
                  </button>

                  <button
                    type="button"
                    title="Close"
                    onClick={() => setShowNotifications(false)}
                  >
                    <X size={18} />
                  </button>
                </div>
              </div>

              {/* Error */}
              {notificationError && (
                <p className="notification-error">
                  {notificationError}
                </p>
              )}

              {/* Notification List */}
              <div className="notification-list">
                {loadingNotifications ? (
                  <p className="notification-empty">
                    Loading notifications...
                  </p>
                ) : notifications.length === 0 ? (
                  <p className="notification-empty">
                    No notifications found.
                  </p>
                ) : (
                  notifications.map((item) => {
                    const style = getNotificationStyle(item)
                    const Icon = style.Icon

                    return (
                      <div
                        key={item.id}
                        className={`notification-item ${
                          item.is_read ? 'read' : 'unread'
                        }`}
                      >
                        {/* Risk Icon */}
                        <div
                          className={`notification-indicator ${style.className}`}
                        >
                          <Icon size={19} />
                        </div>

                        <div className="notification-content">
                          <div className="notification-title-row">
                            <strong>{item.title}</strong>

                            {/* Read / Unread Label */}
                            <span
                              className={`read-status ${
                                item.is_read ? 'is-read' : 'is-unread'
                              }`}
                            >
                              {item.is_read ? 'Read' : 'Unread'}
                            </span>
                          </div>

                          <p>{item.message}</p>

                          {item.account_username && (
                            <span className="notification-username">
                              @{item.account_username}
                            </span>
                          )}

                          {/* Risk and Date */}
                          <div className="notification-meta">
                            <span
                              className={`notification-risk ${style.className}`}
                            >
                              {style.label}
                            </span>

                            <span>
                              {formatDate(item.created_at)}
                            </span>
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="notification-actions">
                          {!item.is_read && (
                            <button
                              type="button"
                              title="Mark as read"
                              onClick={() => handleMarkRead(item.id)}
                            >
                              <Check size={16} />
                            </button>
                          )}

                          <button
                            type="button"
                            title="Delete notification"
                            onClick={() => handleDelete(item.id)}
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </div>
                    )
                  })
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}



// import { useEffect, useState, useCallback } from 'react'
// import {
//   Menu,
//   Bell,
//   Check,
//   CheckCheck,
//   Trash2,
//   X,
//   RefreshCw,
//   ShieldCheck,
//   AlertTriangle,
//   ShieldAlert,
//   CircleAlert,
// } from 'lucide-react'

// import { getDashboardSummary } from '../../services/detectionService'

// import {
//   getNotifications,
//   markNotificationAsRead,
//   markAllNotificationsAsRead,
//   deleteNotification,
// } from '../../services/notificationService'

// // Notification type and risk indicator
// const getNotificationStyle = (item) => {
//   const type = (item.type || '').toLowerCase()
//   const risk = (item.risk_level || '').toLowerCase()

//   if (type === 'high_risk' || risk.includes('high')) {
//     return {
//       label: 'High Risk',
//       className: 'high',
//       Icon: ShieldAlert,
//     }
//   }

//   if (type === 'medium_risk' || risk.includes('medium')) {
//     return {
//       label: 'Medium Risk',
//       className: 'medium',
//       Icon: AlertTriangle,
//     }
//   }

//   if (type === 'analysis_failed') {
//     return {
//       label: 'Analysis Failed',
//       className: 'failed',
//       Icon: CircleAlert,
//     }
//   }

//   if (type === 'analysis_completed') {
//     return {
//       label: item.risk_level || 'Analysis Completed',
//       className: 'success',
//       Icon: ShieldCheck,
//     }
//   }

//   return {
//     label: item.risk_level || 'Notification',
//     className: 'default',
//     Icon: Bell,
//   }
// }

// export default function Navbar({ title, subtitle, onMenuClick }) {
//   const [online, setOnline] = useState(null)

//   const [notifications, setNotifications] = useState([])
//   const [unreadCount, setUnreadCount] = useState(0)

//   const [showNotifications, setShowNotifications] = useState(false)
//   const [loadingNotifications, setLoadingNotifications] = useState(false)
//   const [notificationError, setNotificationError] = useState('')

//   // Backend status check
//   useEffect(() => {
//     let alive = true

//     const ping = () => {
//       getDashboardSummary()
//         .then(() => {
//           if (alive) setOnline(true)
//         })
//         .catch(() => {
//           if (alive) setOnline(false)
//         })
//     }

//     ping()

//     const timer = setInterval(ping, 30000)

//     return () => {
//       alive = false
//       clearInterval(timer)
//     }
//   }, [])

//   // Fetch notifications from backend
//   const fetchNotifications = useCallback(async () => {
//     setLoadingNotifications(true)
//     setNotificationError('')

//     try {
//       const response = await getNotifications()

//       const items = Array.isArray(response?.notifications)
//         ? response.notifications
//         : Array.isArray(response?.items)
//           ? response.items
//           : Array.isArray(response?.results)
//             ? response.results
//             : Array.isArray(response)
//               ? response
//               : []

//       setNotifications(items)

//       const unread =
//         response?.unread_count ??
//         items.filter((item) => !item.is_read).length

//       setUnreadCount(Number(unread) || 0)
//     } catch (error) {
//       setNotificationError(
//         error.message || 'Unable to load notifications'
//       )
//     } finally {
//       setLoadingNotifications(false)
//     }
//   }, [])

//   // Initial load and automatic refresh
//   useEffect(() => {
//     fetchNotifications()

//     const timer = setInterval(fetchNotifications, 30000)

//     return () => clearInterval(timer)
//   }, [fetchNotifications])

//   // Notification bell
//   const handleBellClick = () => {
//     const nextState = !showNotifications

//     setShowNotifications(nextState)

//     if (nextState) {
//       fetchNotifications()
//     }
//   }

//   // Mark one notification as read
//   const handleMarkRead = async (id) => {
//     try {
//       await markNotificationAsRead(id)
//       await fetchNotifications()
//     } catch (error) {
//       setNotificationError(
//         error.message || 'Unable to mark notification as read'
//       )
//     }
//   }

//   // Mark all notifications as read
//   const handleMarkAllRead = async () => {
//     try {
//       await markAllNotificationsAsRead()
//       await fetchNotifications()
//     } catch (error) {
//       setNotificationError(
//         error.message || 'Unable to mark all notifications as read'
//       )
//     }
//   }

//   // Delete notification
//   const handleDelete = async (id) => {
//     try {
//       await deleteNotification(id)
//       await fetchNotifications()
//     } catch (error) {
//       setNotificationError(
//         error.message || 'Unable to delete notification'
//       )
//     }
//   }

//   // Format notification date
//   const formatDate = (date) => {
//     if (!date) return ''

//     const parsedDate = new Date(date)

//     if (Number.isNaN(parsedDate.getTime())) return ''

//     return parsedDate.toLocaleString('en-IN', {
//       day: '2-digit',
//       month: 'short',
//       year: 'numeric',
//       hour: '2-digit',
//       minute: '2-digit',
//     })
//   }

//   return (
//     <header className="topbar">
//       <div className="topbar-left">
//         <button
//           type="button"
//           className="mobile-menu"
//           onClick={onMenuClick}
//           aria-label="Open menu"
//         >
//           <Menu size={22} />
//         </button>

//         <div>
//           <h1>{title}</h1>
//           <p>{subtitle}</p>
//         </div>
//       </div>

//       <div className="topbar-actions">
//         <span className={`sys-pill ${online === false ? 'off' : ''}`}>
//           <i />
//           {online === null
//             ? 'Checking...'
//             : online
//               ? 'System Online'
//               : 'Backend Offline'}
//         </span>

//         {/* Notification Bell */}
//         <div className="notification-wrapper">
//           <button
//             type="button"
//             className="bell"
//             title="Notifications"
//             aria-label={`Notifications, ${unreadCount} unread`}
//             aria-expanded={showNotifications}
//             onClick={handleBellClick}
//           >
//             <Bell size={18} />

//             {unreadCount > 0 && (
//               <span className="notification-count">
//                 {unreadCount > 99 ? '99+' : unreadCount}
//               </span>
//             )}
//           </button>

//           {/* Notification Dropdown */}
//           {showNotifications && (
//             <div className="notification-dropdown">

//               {/* Header */}
//               <div className="notification-header">
//                 <div>
//                   <h3>Notifications</h3>
//                   <span>{unreadCount} unread</span>
//                 </div>

//                 <div className="notification-header-actions">
//                   {unreadCount > 0 && (
//                     <button
//                       type="button"
//                       title="Mark all as read"
//                       onClick={handleMarkAllRead}
//                     >
//                       <CheckCheck size={17} />
//                     </button>
//                   )}

//                   <button
//                     type="button"
//                     title="Refresh notifications"
//                     onClick={fetchNotifications}
//                   >
//                     <RefreshCw
//                       size={16}
//                       className={loadingNotifications ? 'spin' : ''}
//                     />
//                   </button>

//                   <button
//                     type="button"
//                     title="Close"
//                     onClick={() => setShowNotifications(false)}
//                   >
//                     <X size={18} />
//                   </button>
//                 </div>
//               </div>

//               {/* Error */}
//               {notificationError && (
//                 <p className="notification-error">
//                   {notificationError}
//                 </p>
//               )}

//               {/* Notification List */}
//               <div className="notification-list">
//                 {loadingNotifications ? (
//                   <p className="notification-empty">
//                     Loading notifications...
//                   </p>
//                 ) : notifications.length === 0 ? (
//                   <p className="notification-empty">
//                     No notifications found.
//                   </p>
//                 ) : (
//                   notifications.map((item) => {
//                     const style = getNotificationStyle(item)
//                     const Icon = style.Icon

//                     return (
//                       <div
//                         key={item.id}
//                         className={`notification-item ${
//                           item.is_read ? 'read' : 'unread'
//                         }`}
//                       >
//                         <div className={`notification-indicator ${style.className}`}>
//                           <Icon size={19} />
//                         </div>

//                         <div className="notification-content">
//                           <div className="notification-title-row">
//                             <strong>{item.title}</strong>

//                             {!item.is_read && (
//                               <span className="unread-dot" />
//                             )}
//                           </div>

//                           <p>{item.message}</p>

//                           {item.account_username && (
//                             <span className="notification-username">
//                               @{item.account_username}
//                             </span>
//                           )}

//                           <div className="notification-meta">
//                             <span className={`notification-risk ${style.className}`}>
//                               {style.label}
//                             </span>

//                             <span>
//                               {formatDate(item.created_at)}
//                             </span>
//                           </div>
//                         </div>

//                         <div className="notification-actions">
//                           {!item.is_read && (
//                             <button
//                               type="button"
//                               title="Mark as read"
//                               onClick={() => handleMarkRead(item.id)}
//                             >
//                               <Check size={16} />
//                             </button>
//                           )}

//                           <button
//                             type="button"
//                             title="Delete notification"
//                             onClick={() => handleDelete(item.id)}
//                           >
//                             <Trash2 size={16} />
//                           </button>
//                         </div>
//                       </div>
//                     )
//                   })
//                 )}
//               </div>
//             </div>
//           )}
//         </div>
//       </div>
//     </header>
//   )
// }





import API from './api'
import { ENDPOINTS } from '../utils/constants'

// 1. Get all notifications
export const getNotifications = () =>
  API.get(ENDPOINTS.notifications).then((res) => res.data)

// 2. Mark single notification as read
export const markNotificationAsRead = (id) =>
  API.patch(ENDPOINTS.notificationRead(id)).then((res) => res.data)

// 3. Mark all notifications as read
export const markAllNotificationsAsRead = () =>
  API.patch(ENDPOINTS.notificationReadAll).then((res) => res.data)

// 4. Delete notification
export const deleteNotification = (id) =>
  API.delete(ENDPOINTS.notificationDelete(id)).then((res) => res.data)

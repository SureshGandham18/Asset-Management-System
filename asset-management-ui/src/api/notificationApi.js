import apiClient from './axiosClient';

export const getUnreadNotifications = async () => {
  const response = await apiClient.get('/notifications/unread');
  return response.data;
};

export const markNotificationRead = async (id) => {
  await apiClient.patch(`/notifications/${id}/read`);
};
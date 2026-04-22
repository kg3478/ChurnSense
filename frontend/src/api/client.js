import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 30000,
})

export const getDashboard = () => api.get('/dashboard').then(r => r.data)
export const getUsers = (params) => api.get('/users', { params }).then(r => r.data)
export const getUser = (id) => api.get(`/users/${id}`).then(r => r.data)
export const getABTest = () => api.get('/ab-test').then(r => r.data)
export const getReport = () => api.get('/report').then(r => r.data)

export default api

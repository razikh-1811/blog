import axios from 'axios';

const API = axios.create({ baseURL: '/api' });

API.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

API.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

// Auth
export const register = (data) => API.post('/auth/register', data);
export const login = (data) => API.post('/auth/login', data);
export const getMe = () => API.get('/auth/me');
export const updateProfile = (data) => API.put('/auth/me', data);
export const changePassword = (data) => API.put('/auth/me/password', data);

// Posts
export const getPosts = (params) => API.get('/posts', { params });
export const getPost = (slug) => API.get(`/posts/${slug}`);
export const createPost = (data) => API.post('/posts', data);
export const updatePost = (id, data) => API.put(`/posts/${id}`, data);
export const deletePost = (id) => API.delete(`/posts/${id}`);
export const likePost = (id) => API.post(`/posts/${id}/like`);
export const getTags = () => API.get('/posts/meta/tags');

// Comments
export const getComments = (slug) => API.get(`/posts/${slug}/comments`);
export const addComment = (slug, data) => API.post(`/posts/${slug}/comments`, data);
export const editComment = (slug, commentId, data) => API.put(`/posts/${slug}/comments/${commentId}`, data);
export const deleteComment = (slug, commentId) => API.delete(`/posts/${slug}/comments/${commentId}`);

export default API;

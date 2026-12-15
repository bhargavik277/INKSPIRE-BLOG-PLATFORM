import api from './axios.js'

export async function fetchPublishedPosts({ page = 1, limit = 6, search = '', category = '' } = {}) {
  const params = { page, limit }
  if (search.trim()) {
    params.search = search.trim()
  }
  if (category.trim()) {
    params.category = category.trim()
  }
  const response = await api.get('/posts', { params })
  return response.data
}

export async function fetchMyPosts({ page = 1, limit = 10 } = {}) {
  const response = await api.get('/posts/mine', {
    params: { page, limit },
  })
  return response.data
}

export async function fetchPublishedPost(postId) {
  const response = await api.get(`/posts/${postId}`)
  return response.data
}

export async function createPost({ title, excerpt, content, category, status }) {
  const response = await api.post('/posts', {
    title,
    excerpt: excerpt?.trim() || null,
    content,
    category: category?.trim() || null,
    status,
  })
  return response.data
}

export async function updatePost(postId, payload) {
  const response = await api.put(`/posts/${postId}`, payload)
  return response.data
}

export async function deletePost(postId) {
  await api.delete(`/posts/${postId}`)
}

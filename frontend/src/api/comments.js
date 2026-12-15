import api from './axios.js'

export async function fetchPostComments(postId) {
  const response = await api.get(`/posts/${postId}/comments`)
  return response.data
}

export async function createPostComment(postId, { content }) {
  const response = await api.post(`/posts/${postId}/comments`, { content })
  return response.data
}

export async function deleteComment(commentId) {
  await api.delete(`/comments/${commentId}`)
}

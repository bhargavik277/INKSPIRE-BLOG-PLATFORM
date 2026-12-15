import { AlertCircle, Loader2, MessageSquare, Send, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'

import { createPostComment, deleteComment, fetchPostComments } from '../api/comments'
import { useAuth } from '../hooks/useAuth'
import { extractApiErrorMessage } from '../utils/apiErrors'
import { formatEditorialDate } from '../utils/postFormatters'

export default function CommentsSection({ postId }) {
  const { user, isAuthenticated } = useAuth()
  const location = useLocation()

  const [comments, setComments] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  const [content, setContent] = useState('')
  const [submitError, setSubmitError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [deletingId, setDeletingId] = useState(null)

  const [reloadTick, setReloadTick] = useState(0)

  useEffect(() => {
    let cancelled = false

    async function loadComments() {
      try {
        const data = await fetchPostComments(postId)
        if (!cancelled) {
          setComments(Array.isArray(data) ? data : [])
          setLoadError('')
        }
      } catch (error) {
        if (!cancelled) {
          setLoadError(extractApiErrorMessage(error, 'Unable to load comments.'))
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false)
        }
      }
    }

    loadComments()
    return () => {
      cancelled = true
    }
  }, [postId, reloadTick])

  function handleRetryComments() {
    setIsLoading(true)
    setLoadError('')
    setReloadTick((t) => t + 1)
  }

  async function handleAddComment(event) {
    event.preventDefault()
    setSubmitError('')

    const trimmed = content.trim()
    if (!trimmed) {
      setSubmitError('Please write a comment before posting.')
      return
    }

    setIsSubmitting(true)
    try {
      const created = await createPostComment(postId, { content: trimmed })
      setComments((prev) => [...prev, created])
      setContent('')
    } catch (error) {
      setSubmitError(extractApiErrorMessage(error, 'Unable to post your comment.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleDeleteComment(commentId) {
    setDeletingId(commentId)
    try {
      await deleteComment(commentId)
      setComments((prev) => prev.filter((item) => item.id !== commentId))
    } catch (error) {
      setSubmitError(extractApiErrorMessage(error, 'Unable to delete comment.'))
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <section className="mt-14 pt-10 border-t border-[#E7E2D8]" aria-labelledby="comments-heading">
      <div className="flex items-center gap-2.5 mb-6">
        <MessageSquare className="w-5 h-5 text-indigo-700" />
        <h2 id="comments-heading" className="font-serif text-2xl font-semibold text-[#1D2433]">
          Responses ({comments.length})
        </h2>
      </div>

      {isAuthenticated ? (
        <form
          onSubmit={handleAddComment}
          className="mb-8 rounded-xl border border-[#E7E2D8] bg-white p-4 sm:p-5 shadow-xs"
        >
          <label htmlFor="new-comment" className="block text-xs font-medium text-[#5B6475] mb-2">
            Commenting as <span className="text-[#1D2433] font-semibold">@{user?.username}</span>
          </label>
          <textarea
            id="new-comment"
            rows={3}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Share a thoughtful response…"
            disabled={isSubmitting}
            className="w-full rounded-lg border border-[#DCD5C9] bg-[#FAF8F5] px-3.5 py-2.5 text-sm text-[#1D2433] placeholder-[#8A92A3] focus:border-indigo-600 focus:bg-white focus:outline-none disabled:opacity-60"
          />

          {submitError && (
            <p role="alert" className="mt-2 text-xs text-rose-700 flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{submitError}</span>
            </p>
          )}

          <div className="mt-3 flex justify-end">
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-700 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-600 disabled:opacity-60 transition-colors cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Posting…</span>
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  <span>Post response</span>
                </>
              )}
            </button>
          </div>
        </form>
      ) : (
        <div className="mb-8 rounded-xl border border-[#E7E2D8] bg-white p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <p className="text-sm text-[#4A5568]">
            Sign in to share your thoughts and join the discussion.
          </p>
          <Link
            to="/login"
            state={{ from: location }}
            className="inline-flex items-center justify-center rounded-lg bg-indigo-700 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-600 transition-colors shrink-0"
          >
            Sign in to comment
          </Link>
        </div>
      )}

      {isLoading ? (
        <div className="space-y-4">
          {[1, 2].map((item) => (
            <div
              key={item}
              className="rounded-xl border border-[#E7E2D8] bg-white p-5 animate-pulse space-y-2"
            >
              <div className="h-3.5 w-32 rounded bg-[#EAE5DC]" />
              <div className="h-4 w-full rounded bg-[#F1EDE4]" />
            </div>
          ))}
        </div>
      ) : loadError ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 flex items-center justify-between gap-3">
          <span>{loadError}</span>
          <button
            type="button"
            onClick={handleRetryComments}
            className="text-xs font-semibold underline hover:no-underline cursor-pointer"
          >
            Retry
          </button>
        </div>
      ) : comments.length === 0 ? (
        <p className="text-sm text-[#6B7280] py-4">
          No responses yet. Be the first to leave a thoughtful note.
        </p>
      ) : (
        <ul className="space-y-4">
          {comments.map((comment) => {
            const isOwner = Boolean(user && user.id === comment.author_id)
            const displayAuthor = comment.author_username
              ? `@${comment.author_username}`
              : `Author #${comment.author_id}`

            return (
              <li
                key={comment.id}
                className="rounded-xl border border-[#E7E2D8] bg-white p-5"
              >
                <div className="flex items-center justify-between gap-3 mb-2">
                  <div className="flex items-center gap-2 text-xs text-[#5B6475]">
                    <span className="font-semibold text-[#1D2433]">{displayAuthor}</span>
                    <span aria-hidden="true">·</span>
                    <time dateTime={comment.created_at}>
                      {formatEditorialDate(comment.created_at)}
                    </time>
                  </div>

                  {isOwner && (
                    <button
                      type="button"
                      onClick={() => handleDeleteComment(comment.id)}
                      disabled={deletingId === comment.id}
                      className="inline-flex items-center gap-1 text-xs font-medium text-rose-700 hover:text-rose-800 disabled:opacity-50 cursor-pointer"
                      aria-label="Delete comment"
                    >
                      {deletingId === comment.id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="w-3.5 h-3.5" />
                      )}
                      <span>Delete</span>
                    </button>
                  )}
                </div>

                <p className="text-sm text-[#2D3545] leading-relaxed whitespace-pre-line">
                  {comment.content}
                </p>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

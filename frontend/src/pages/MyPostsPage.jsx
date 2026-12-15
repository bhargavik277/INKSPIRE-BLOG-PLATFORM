import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Clock,
  Edit3,
  ExternalLink,
  FileText,
  Loader2,
  PenSquare,
  Trash2,
} from 'lucide-react'
import { motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import { deletePost, fetchMyPosts } from '../api/posts'
import { extractApiErrorMessage } from '../utils/apiErrors'
import { calculateReadingTime, formatEditorialDate } from '../utils/postFormatters'

const PAGE_LIMIT = 10

export default function MyPostsPage() {
  const [posts, setPosts] = useState([])
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(0)
  const [total, setTotal] = useState(0)

  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [confirmDeleteId, setConfirmDeleteId] = useState(null)
  const [deletingId, setDeletingId] = useState(null)
  const [reloadTick, setReloadTick] = useState(0)

  useEffect(() => {
    let cancelled = false

    async function loadMyPosts() {
      try {
        const data = await fetchMyPosts({ page, limit: PAGE_LIMIT })
        if (!cancelled) {
          setPosts(data.items || [])
          setTotal(data.total || 0)
          setTotalPages(data.total_pages || 0)
          setError('')
        }
      } catch (err) {
        if (!cancelled) {
          setError(extractApiErrorMessage(err, 'Unable to load your posts.'))
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false)
        }
      }
    }

    loadMyPosts()
    return () => {
      cancelled = true
    }
  }, [page, reloadTick])

  function handleRetryMyPosts() {
    setIsLoading(true)
    setError('')
    setReloadTick((t) => t + 1)
  }

  async function handleDelete(postId) {
    setDeletingId(postId)
    try {
      await deletePost(postId)
      setConfirmDeleteId(null)
      setIsLoading(true)
      if (posts.length === 1 && page > 1) {
        setPage((p) => p - 1)
      } else {
        setReloadTick((t) => t + 1)
      }
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Unable to delete post.'))
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <main className="max-w-4xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 border-b border-[#E7E2D8] pb-6 mb-8">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-indigo-700 mb-1.5">
            Author Workspace
          </p>
          <h1 className="font-serif text-3xl font-semibold text-[#1D2433]">My Posts</h1>
          <p className="text-sm text-[#5B6475] mt-1">
            Manage your published stories and private drafts.
          </p>
        </div>

        <Link
          to="/write"
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-600 transition-colors shrink-0"
        >
          <PenSquare className="w-4 h-4" />
          <span>New story</span>
        </Link>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="rounded-xl border border-[#E7E2D8] bg-white p-5 animate-pulse space-y-2.5"
            >
              <div className="h-4 w-24 rounded bg-[#EAE5DC]" />
              <div className="h-5 w-2/3 rounded bg-[#E6E0D5]" />
              <div className="h-3.5 w-44 rounded bg-[#F1EDE4]" />
            </div>
          ))}
        </div>
      ) : error ? (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 p-5 flex items-center justify-between gap-4 text-rose-900"
        >
          <div className="flex items-center gap-2.5 text-sm">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={handleRetryMyPosts}
            className="rounded-lg border border-rose-300 bg-white px-3.5 py-1.5 text-xs font-medium text-rose-800 cursor-pointer"
          >
            Retry
          </button>
        </div>
      ) : posts.length === 0 ? (
        <div className="rounded-xl border border-[#E7E2D8] bg-white p-10 text-center">
          <FileText className="w-8 h-8 text-indigo-700/70 mx-auto mb-3" />
          <h2 className="font-serif text-xl font-semibold text-[#1D2433] mb-1.5">
            You haven’t written any stories yet
          </h2>
          <p className="text-sm text-[#5B6475] max-w-md mx-auto mb-5">
            Start a private draft or publish your first essay to the Inkspire feed.
          </p>
          <Link
            to="/write"
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-700 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-600"
          >
            <PenSquare className="w-4 h-4" />
            <span>Write your first story</span>
          </Link>
        </div>
      ) : (
        <>
          <ul className="space-y-4">
            {posts.map((post) => {
              const isPublished = post.status === 'published'
              return (
                <motion.li
                  key={post.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2 }}
                  className="rounded-xl border border-[#E7E2D8] bg-white p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          isPublished
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                            : 'bg-amber-50 text-amber-800 border border-amber-200'
                        }`}
                      >
                        {isPublished ? 'Published' : 'Draft'}
                      </span>
                      <span className="text-xs text-[#6B7280]">
                        {post.category || 'General'}
                      </span>
                    </div>

                    <h2 className="font-serif text-xl font-semibold text-[#1D2433] truncate">
                      {post.title}
                    </h2>

                    <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-[#5B6475]">
                      <time dateTime={post.updated_at}>
                        Updated {formatEditorialDate(post.updated_at)}
                      </time>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        <span>{calculateReadingTime(post.content)}</span>
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {isPublished && (
                      <Link
                        to={`/posts/${post.id}`}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCD5C9] bg-[#FAF8F5] px-3 py-1.5 text-xs font-medium text-[#1D2433] hover:bg-[#F1ECE2]"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>View</span>
                      </Link>
                    )}

                    <Link
                      to={`/posts/${post.id}/edit`}
                      state={{ post }}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCD5C9] bg-white px-3 py-1.5 text-xs font-medium text-[#1D2433] hover:bg-[#F3EFE7]"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </Link>

                    {confirmDeleteId === post.id ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleDelete(post.id)}
                          disabled={deletingId === post.id}
                          className="inline-flex items-center gap-1 rounded-lg bg-rose-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-rose-600 disabled:opacity-60 cursor-pointer"
                        >
                          {deletingId === post.id && (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          )}
                          <span>Confirm</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          disabled={deletingId === post.id}
                          className="rounded-lg border border-[#DCD5C9] px-2.5 py-1.5 text-xs font-medium text-[#4A5568] cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(post.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    )}
                  </div>
                </motion.li>
              )
            })}
          </ul>

          {totalPages > 1 && (
            <nav
              aria-label="My posts pagination"
              className="mt-8 pt-6 border-t border-[#E7E2D8] flex items-center justify-between text-sm"
            >
              <span className="text-xs text-[#5B6475]">
                Page {page} of {totalPages} ({total} {total === 1 ? 'post' : 'posts'})
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page <= 1}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#DCD5C9] bg-white px-3 py-1.5 text-xs font-medium text-[#1D2433] hover:bg-[#F3EFE7] disabled:opacity-45 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Previous</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page >= totalPages}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#DCD5C9] bg-white px-3 py-1.5 text-xs font-medium text-[#1D2433] hover:bg-[#F3EFE7] disabled:opacity-45 cursor-pointer"
                >
                  <span>Next</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </nav>
          )}
        </>
      )}
    </main>
  )
}

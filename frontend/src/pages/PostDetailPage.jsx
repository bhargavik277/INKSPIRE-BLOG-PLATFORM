import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  Clock,
  Edit3,
  Loader2,
  Trash2,
  User,
} from 'lucide-react'
import { motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'

import { deletePost, fetchPublishedPost } from '../api/posts'
import CommentsSection from '../components/CommentsSection'
import { useAuth } from '../hooks/useAuth'
import { extractApiErrorMessage } from '../utils/apiErrors'
import { calculateReadingTime, formatEditorialDate } from '../utils/postFormatters'

export default function PostDetailPage() {
  const { postId } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()

  const [post, setPost] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)

  useEffect(() => {
    let cancelled = false

    async function loadPost() {
      setIsLoading(true)
      setError('')
      try {
        const data = await fetchPublishedPost(postId)
        if (!cancelled) {
          setPost(data)
        }
      } catch (err) {
        if (!cancelled) {
          setError(extractApiErrorMessage(err, 'Story not found.'))
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false)
        }
      }
    }

    loadPost()
    return () => {
      cancelled = true
    }
  }, [postId])

  async function handleDeletePost() {
    setIsDeleting(true)
    try {
      await deletePost(post.id)
      navigate('/my-posts', { replace: true })
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Unable to delete this story.'))
      setIsDeleting(false)
      setConfirmDelete(false)
    }
  }

  if (isLoading) {
    return (
      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-12 animate-pulse space-y-5">
        <div className="h-4 w-28 rounded bg-[#E7E2D8]" />
        <div className="h-10 w-5/6 rounded bg-[#E2DDD2]" />
        <div className="h-4 w-64 rounded bg-[#EAE5DC]" />
        <div className="pt-6 space-y-3">
          <div className="h-4 w-full rounded bg-[#EFEBE2]" />
          <div className="h-4 w-full rounded bg-[#EFEBE2]" />
          <div className="h-4 w-4/5 rounded bg-[#EFEBE2]" />
        </div>
      </main>
    )
  }

  if (error || !post) {
    return (
      <main className="max-w-2xl mx-auto px-4 sm:px-6 py-16">
        <div className="rounded-xl border border-[#E7E2D8] bg-white p-8 text-center">
          <AlertCircle className="w-8 h-8 text-rose-600 mx-auto mb-3" />
          <h1 className="font-serif text-2xl font-semibold text-[#1D2433] mb-2">
            Story unavailable
          </h1>
          <p className="text-sm text-[#5B6475] mb-6">
            {error || 'This story may have been removed or is not published yet.'}
          </p>
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-700 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-600"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to stories</span>
          </Link>
        </div>
      </main>
    )
  }

  const isAuthor = Boolean(user && user.id === post.author_id)
  const authorLabel = post.author_username
    ? `@${post.author_username}`
    : `Author #${post.author_id}`
  const paragraphs = post.content.split(/\n{2,}/).filter((block) => block.trim())

  return (
    <main className="max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#5B6475] hover:text-[#1D2433] mb-8"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>All stories</span>
      </Link>

      <motion.article
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
      >
        <header className="mb-8 pb-8 border-b border-[#E7E2D8]">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <span className="inline-block rounded-full bg-[#F3EFE7] px-3 py-1 text-xs font-medium text-[#3C4659]">
              {post.category || 'General'}
            </span>

            {isAuthor && (
              <div className="flex items-center gap-2">
                <Link
                  to={`/posts/${post.id}/edit`}
                  state={{ post }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCD5C9] bg-white px-3 py-1.5 text-xs font-medium text-[#1D2433] hover:bg-[#F3EFE7]"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit</span>
                </Link>

                {confirmDelete ? (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleDeletePost}
                      disabled={isDeleting}
                      className="inline-flex items-center gap-1 rounded-lg bg-rose-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-rose-600 disabled:opacity-60 cursor-pointer"
                    >
                      {isDeleting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      <span>Confirm delete</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      disabled={isDeleting}
                      className="rounded-lg border border-[#DCD5C9] bg-white px-2.5 py-1.5 text-xs font-medium text-[#4A5568] cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                )}
              </div>
            )}
          </div>

          <h1 className="font-serif text-3xl sm:text-4xl lg:text-[2.6rem] font-semibold text-[#1D2433] leading-tight tracking-tight mb-4">
            {post.title}
          </h1>

          {post.excerpt && (
            <p className="text-lg text-[#4A5568] leading-relaxed mb-6">{post.excerpt}</p>
          )}

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-[#5B6475]">
            <span className="inline-flex items-center gap-1.5 font-medium text-[#1D2433]">
              <User className="w-4 h-4 text-indigo-700" />
              <span>{authorLabel}</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="w-4 h-4" />
              <time dateTime={post.created_at}>{formatEditorialDate(post.created_at)}</time>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="w-4 h-4" />
              <span>{calculateReadingTime(post.content)}</span>
            </span>
          </div>
        </header>

        <div className="space-y-6 text-[#252D3D] text-[1.0625rem] leading-[1.8]">
          {paragraphs.map((paragraph, index) => (
            <p key={index} className="whitespace-pre-line">
              {paragraph}
            </p>
          ))}
        </div>
      </motion.article>

      <CommentsSection postId={post.id} />
    </main>
  )
}

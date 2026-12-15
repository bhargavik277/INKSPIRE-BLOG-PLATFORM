import { AlertCircle, ArrowLeft, Loader2, Save, Send, Trash2 } from 'lucide-react'
import { motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'

import {
  createPost,
  deletePost,
  fetchMyPosts,
  fetchPublishedPost,
  updatePost,
} from '../api/posts'
import { useAuth } from '../hooks/useAuth'
import { extractApiErrorMessage } from '../utils/apiErrors'
import { calculateReadingTime } from '../utils/postFormatters'

const SUGGESTED_CATEGORIES = ['Engineering', 'Backend', 'Frontend', 'Design', 'Culture', 'General']

export default function PostEditorPage() {
  const { postId } = useParams()
  const isEditMode = Boolean(postId)
  const { user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [title, setTitle] = useState('')
  const [excerpt, setExcerpt] = useState('')
  const [category, setCategory] = useState('')
  const [content, setContent] = useState('')

  const [isLoadingPost, setIsLoadingPost] = useState(isEditMode)
  const [loadError, setLoadError] = useState('')
  const [submitError, setSubmitError] = useState('')
  const [savingStatus, setSavingStatus] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)

  useEffect(() => {
    if (!isEditMode) return undefined
    let cancelled = false

    async function loadExistingPost() {
      setIsLoadingPost(true)
      setLoadError('')

      const statePost = location.state?.post
      if (statePost && String(statePost.id) === String(postId)) {
        if (!cancelled) {
          setTitle(statePost.title || '')
          setExcerpt(statePost.excerpt || '')
          setCategory(statePost.category || '')
          setContent(statePost.content || '')
          setIsLoadingPost(false)
        }
        return
      }

      try {
        let found = null
        try {
          found = await fetchPublishedPost(postId)
        } catch (err) {
          if (err?.response?.status === 404) {
            const mine = await fetchMyPosts({ page: 1, limit: 50 })
            found = (mine.items || []).find((item) => String(item.id) === String(postId)) || null
          } else {
            throw err
          }
        }

        if (!cancelled) {
          if (!found) {
            setLoadError('Story not found or you do not have permission to edit it.')
          } else if (user && found.author_id !== user.id) {
            setLoadError('You do not have permission to edit this story.')
          } else {
            setTitle(found.title || '')
            setExcerpt(found.excerpt || '')
            setCategory(found.category || '')
            setContent(found.content || '')
          }
        }
      } catch (err) {
        if (!cancelled) {
          setLoadError(extractApiErrorMessage(err, 'Unable to load story for editing.'))
        }
      } finally {
        if (!cancelled) {
          setIsLoadingPost(false)
        }
      }
    }

    loadExistingPost()
    return () => {
      cancelled = true
    }
  }, [isEditMode, postId, location.state, user])

  async function handleSave(targetStatus) {
    setSubmitError('')

    if (!title.trim()) {
      setSubmitError('Please provide a title for your story.')
      return
    }
    if (!content.trim()) {
      setSubmitError('Please write some content before saving.')
      return
    }

    setSavingStatus(targetStatus)
    try {
      const payload = {
        title: title.trim(),
        excerpt: excerpt.trim() || null,
        category: category.trim() || null,
        content: content.trim(),
        status: targetStatus,
      }

      const saved = isEditMode
        ? await updatePost(postId, payload)
        : await createPost(payload)

      if (targetStatus === 'published') {
        navigate(`/posts/${saved.id}`, { replace: true })
      } else {
        navigate('/my-posts', { replace: true })
      }
    } catch (err) {
      setSubmitError(extractApiErrorMessage(err, 'Unable to save your story.'))
    } finally {
      setSavingStatus('')
    }
  }

  async function handleDelete() {
    setIsDeleting(true)
    try {
      await deletePost(postId)
      navigate('/my-posts', { replace: true })
    } catch (err) {
      setSubmitError(extractApiErrorMessage(err, 'Unable to delete this story.'))
      setIsDeleting(false)
      setConfirmDelete(false)
    }
  }

  if (isLoadingPost) {
    return (
      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-12 flex items-center gap-3 text-sm text-[#5B6475]">
        <Loader2 className="w-4 h-4 animate-spin text-indigo-700" />
        <span>Loading story editor…</span>
      </main>
    )
  }

  if (loadError) {
    return (
      <main className="max-w-2xl mx-auto px-4 sm:px-6 py-14">
        <div className="rounded-xl border border-rose-200 bg-white p-8 text-center">
          <AlertCircle className="w-8 h-8 text-rose-600 mx-auto mb-3" />
          <h1 className="font-serif text-2xl font-semibold text-[#1D2433] mb-2">
            Cannot open editor
          </h1>
          <p className="text-sm text-[#5B6475] mb-6">{loadError}</p>
          <Link
            to="/my-posts"
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-700 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-600"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to My Posts</span>
          </Link>
        </div>
      </main>
    )
  }

  const wordCount = content.trim() ? content.trim().split(/\s+/).length : 0

  return (
    <main className="max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
      <div className="flex items-center justify-between gap-4 mb-8">
        <Link
          to="/my-posts"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#5B6475] hover:text-[#1D2433]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>My Posts</span>
        </Link>

        <span className="text-xs text-[#6B7280]">
          {wordCount} {wordCount === 1 ? 'word' : 'words'} · {calculateReadingTime(content)}
        </span>
      </div>

      <motion.section
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="rounded-2xl border border-[#E7E2D8] bg-white p-6 sm:p-8 shadow-xs"
      >
        <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1D2433] mb-6">
          {isEditMode ? 'Edit story' : 'Write a new story'}
        </h1>

        {submitError && (
          <div
            role="alert"
            className="mb-6 flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
          >
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <span>{submitError}</span>
          </div>
        )}

        <div className="space-y-5">
          <div>
            <label htmlFor="post-title" className="block text-sm font-medium text-[#2D3545] mb-1.5">
              Title
            </label>
            <input
              id="post-title"
              type="text"
              maxLength={200}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Give your story a clear, memorable title"
              disabled={Boolean(savingStatus) || isDeleting}
              className="w-full rounded-lg border border-[#DCD5C9] bg-[#FAF8F5] px-4 py-3 font-serif text-xl text-[#1D2433] placeholder-[#8A92A3] focus:border-indigo-600 focus:bg-white focus:outline-none disabled:opacity-60"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="post-category"
                className="block text-sm font-medium text-[#2D3545] mb-1.5"
              >
                Category
              </label>
              <input
                id="post-category"
                list="inkspire-categories"
                maxLength={100}
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="e.g. Engineering, Design"
                disabled={Boolean(savingStatus) || isDeleting}
                className="w-full rounded-lg border border-[#DCD5C9] bg-[#FAF8F5] px-3.5 py-2.5 text-sm text-[#1D2433] placeholder-[#8A92A3] focus:border-indigo-600 focus:bg-white focus:outline-none disabled:opacity-60"
              />
              <datalist id="inkspire-categories">
                {SUGGESTED_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat} />
                ))}
              </datalist>
            </div>

            <div>
              <label
                htmlFor="post-excerpt"
                className="block text-sm font-medium text-[#2D3545] mb-1.5"
              >
                Excerpt <span className="text-xs font-normal text-[#7A8294]">(optional)</span>
              </label>
              <input
                id="post-excerpt"
                type="text"
                maxLength={500}
                value={excerpt}
                onChange={(e) => setExcerpt(e.target.value)}
                placeholder="A concise 1–2 sentence summary"
                disabled={Boolean(savingStatus) || isDeleting}
                className="w-full rounded-lg border border-[#DCD5C9] bg-[#FAF8F5] px-3.5 py-2.5 text-sm text-[#1D2433] placeholder-[#8A92A3] focus:border-indigo-600 focus:bg-white focus:outline-none disabled:opacity-60"
              />
            </div>
          </div>

          <div>
            <label htmlFor="post-content" className="block text-sm font-medium text-[#2D3545] mb-1.5">
              Content
            </label>
            <textarea
              id="post-content"
              rows={14}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write your story here. Separate paragraphs with a blank line…"
              disabled={Boolean(savingStatus) || isDeleting}
              className="w-full rounded-lg border border-[#DCD5C9] bg-[#FAF8F5] px-4 py-3 text-base leading-relaxed text-[#1D2433] placeholder-[#8A92A3] focus:border-indigo-600 focus:bg-white focus:outline-none disabled:opacity-60"
            />
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-[#E7E2D8] flex flex-wrap items-center justify-between gap-4">
          {isEditMode ? (
            confirmDelete ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={isDeleting}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-rose-700 px-3.5 py-2 text-sm font-medium text-white hover:bg-rose-600 disabled:opacity-60 cursor-pointer"
                >
                  {isDeleting && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Confirm delete</span>
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  disabled={isDeleting}
                  className="rounded-lg border border-[#DCD5C9] px-3 py-2 text-sm font-medium text-[#4A5568] cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                disabled={Boolean(savingStatus)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-sm font-medium text-rose-700 hover:bg-rose-100 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>Delete post</span>
              </button>
            )
          ) : (
            <div />
          )}

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => handleSave('draft')}
              disabled={Boolean(savingStatus) || isDeleting}
              className="inline-flex items-center gap-2 rounded-lg border border-[#DCD5C9] bg-white px-4 py-2.5 text-sm font-medium text-[#1D2433] hover:bg-[#F3EFE7] disabled:opacity-60 cursor-pointer"
            >
              {savingStatus === 'draft' ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4 text-[#5B6475]" />
              )}
              <span>{savingStatus === 'draft' ? 'Saving draft…' : 'Save as draft'}</span>
            </button>

            <button
              type="button"
              onClick={() => handleSave('published')}
              disabled={Boolean(savingStatus) || isDeleting}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-600 disabled:opacity-60 cursor-pointer"
            >
              {savingStatus === 'published' ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
              <span>
                {savingStatus === 'published'
                  ? 'Publishing…'
                  : isEditMode
                    ? 'Publish changes'
                    : 'Publish'}
              </span>
            </button>
          </div>
        </div>
      </motion.section>
    </main>
  )
}

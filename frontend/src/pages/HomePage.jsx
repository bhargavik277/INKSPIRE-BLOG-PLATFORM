import {
  AlertCircle,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Clock,
  PenSquare,
  Search,
  X,
} from 'lucide-react'
import { motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import { fetchPublishedPosts } from '../api/posts'
import { useAuth } from '../hooks/useAuth'
import { extractApiErrorMessage } from '../utils/apiErrors'
import {
  calculateReadingTime,
  formatEditorialDate,
  getPostExcerpt,
} from '../utils/postFormatters'

const CATEGORIES = ['All', 'Engineering', 'Backend', 'Frontend', 'Design', 'Culture', 'General']
const PAGE_LIMIT = 6

export default function HomePage() {
  const { isAuthenticated } = useAuth()

  const [posts, setPosts] = useState([])
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(0)
  const [total, setTotal] = useState(0)

  const [searchInput, setSearchInput] = useState('')
  const [activeSearch, setActiveSearch] = useState('')
  const [activeCategory, setActiveCategory] = useState('All')

  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadTick, setReloadTick] = useState(0)

  useEffect(() => {
    let cancelled = false

    async function loadFeed() {
      try {
        const data = await fetchPublishedPosts({
          page,
          limit: PAGE_LIMIT,
          search: activeSearch,
          category: activeCategory === 'All' ? '' : activeCategory,
        })
        if (!cancelled) {
          setPosts(data.items || [])
          setTotal(data.total || 0)
          setTotalPages(data.total_pages || 0)
          setError('')
        }
      } catch (err) {
        if (!cancelled) {
          setError(extractApiErrorMessage(err, 'Unable to load published stories.'))
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false)
        }
      }
    }

    loadFeed()
    return () => {
      cancelled = true
    }
  }, [page, activeSearch, activeCategory, reloadTick])

  function handleRetryFeed() {
    setIsLoading(true)
    setError('')
    setReloadTick((t) => t + 1)
  }

  function handleSearchSubmit(event) {
    event.preventDefault()
    setIsLoading(true)
    setPage(1)
    setActiveSearch(searchInput.trim())
    setReloadTick((t) => t + 1)
  }

  function handleClearFilters() {
    setIsLoading(true)
    setSearchInput('')
    setActiveSearch('')
    setActiveCategory('All')
    setPage(1)
    setReloadTick((t) => t + 1)
  }

  function handleSelectCategory(category) {
    setIsLoading(true)
    setActiveCategory(category)
    setPage(1)
    setReloadTick((t) => t + 1)
  }

  const hasFilters = Boolean(activeSearch || activeCategory !== 'All')

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
      {/* Editorial Header */}
      <motion.section
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="border-b border-[#E7E2D8] pb-8 mb-8 flex flex-col md:flex-row md:items-end md:justify-between gap-6"
      >
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-indigo-700 mb-2">
            Inkspire Journal
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight text-[#1D2433] mb-3">
            Thoughtful writing on craft, engineering, and ideas.
          </h1>
          <p className="text-[#4A5568] leading-relaxed">
            Explore published essays from the Inkspire community, or share your own perspective.
          </p>
        </div>

        <div className="shrink-0">
          <Link
            to={isAuthenticated ? '/write' : '/register'}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-600 transition-colors"
          >
            <PenSquare className="w-4 h-4" />
            <span>{isAuthenticated ? 'Write a story' : 'Start writing'}</span>
          </Link>
        </div>
      </motion.section>

      {/* Search & Category Controls */}
      <section className="mb-8 space-y-4" aria-label="Filter stories">
        <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#7A8294] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search stories by title or content…"
              aria-label="Search stories"
              className="w-full rounded-lg border border-[#DCD5C9] bg-white pl-10 pr-4 py-2.5 text-sm text-[#1D2433] placeholder-[#8A92A3] focus:border-indigo-600 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="rounded-lg border border-[#DCD5C9] bg-white px-4 py-2.5 text-sm font-medium text-[#1D2433] hover:bg-[#F3EFE7] transition-colors cursor-pointer"
          >
            Search
          </button>
          {hasFilters && (
            <button
              type="button"
              onClick={handleClearFilters}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#DCD5C9] bg-[#F5F1E9] px-3.5 py-2.5 text-sm font-medium text-[#4A5568] hover:text-[#1D2433] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
              <span>Clear</span>
            </button>
          )}
        </form>

        <div className="flex flex-wrap items-center gap-2">
          {CATEGORIES.map((category) => {
            const active = activeCategory === category
            return (
              <button
                key={category}
                type="button"
                onClick={() => handleSelectCategory(category)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-indigo-700 text-white'
                    : 'border border-[#E2DDD2] bg-white text-[#4A5568] hover:border-[#C9C1B2] hover:text-[#1D2433]'
                }`}
              >
                {category}
              </button>
            )
          })}
        </div>
      </section>

      {/* Feed Content */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[1, 2, 3, 4].map((item) => (
            <div
              key={item}
              className="rounded-xl border border-[#E7E2D8] bg-white p-6 animate-pulse space-y-3"
            >
              <div className="h-3 w-20 rounded bg-[#EAE5DC]" />
              <div className="h-6 w-3/4 rounded bg-[#E6E0D5]" />
              <div className="h-4 w-full rounded bg-[#F1EDE4]" />
              <div className="h-4 w-5/6 rounded bg-[#F1EDE4]" />
              <div className="pt-2 h-3 w-40 rounded bg-[#EAE5DC]" />
            </div>
          ))}
        </div>
      ) : error ? (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 text-rose-900"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-medium text-sm">Could not load stories</p>
              <p className="text-sm text-rose-700 mt-0.5">{error}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleRetryFeed}
            className="rounded-lg border border-rose-300 bg-white px-4 py-2 text-sm font-medium text-rose-800 hover:bg-rose-100 cursor-pointer shrink-0"
          >
            Try again
          </button>
        </div>
      ) : posts.length === 0 ? (
        <div className="rounded-xl border border-[#E7E2D8] bg-white p-10 text-center">
          <BookOpen className="w-8 h-8 text-indigo-700/70 mx-auto mb-3" />
          <h2 className="font-serif text-xl font-semibold text-[#1D2433] mb-1.5">
            {hasFilters ? 'No matching stories found' : 'No published stories yet'}
          </h2>
          <p className="text-sm text-[#5B6475] max-w-md mx-auto mb-5">
            {hasFilters
              ? 'Try clearing your search query or selecting a different category.'
              : 'Be the first author to publish an article on Inkspire.'}
          </p>
          {hasFilters ? (
            <button
              type="button"
              onClick={handleClearFilters}
              className="rounded-lg border border-[#DCD5C9] bg-[#FAF8F5] px-4 py-2 text-sm font-medium text-[#1D2433] hover:bg-[#F1ECE2] cursor-pointer"
            >
              Reset filters
            </button>
          ) : (
            <Link
              to={isAuthenticated ? '/write' : '/register'}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-700 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-600"
            >
              <PenSquare className="w-4 h-4" />
              <span>Write the first story</span>
            </Link>
          )}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {posts.map((post) => {
              const authorLabel = post.author_username
                ? `@${post.author_username}`
                : `Author #${post.author_id}`

              return (
                <motion.article
                  key={post.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2 }}
                  className="group rounded-xl border border-[#E7E2D8] bg-white p-6 flex flex-col justify-between hover:border-[#CFC7B8] transition-colors"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className="inline-block rounded-full bg-[#F3EFE7] px-2.5 py-0.5 text-xs font-medium text-[#3C4659]">
                        {post.category || 'General'}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs text-[#6B7280]">
                        <Clock className="w-3.5 h-3.5" />
                        <span>{calculateReadingTime(post.content)}</span>
                      </span>
                    </div>

                    <h2 className="font-serif text-xl sm:text-2xl font-semibold text-[#1D2433] leading-snug mb-2.5 group-hover:text-indigo-800 transition-colors">
                      <Link to={`/posts/${post.id}`} className="focus:outline-none">
                        {post.title}
                      </Link>
                    </h2>

                    <p className="text-sm text-[#4A5568] leading-relaxed mb-5">
                      {getPostExcerpt(post)}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-[#F0ECE3] flex items-center justify-between text-xs text-[#5B6475]">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-[#1D2433]">{authorLabel}</span>
                      <span aria-hidden="true">·</span>
                      <time dateTime={post.created_at}>
                        {formatEditorialDate(post.created_at)}
                      </time>
                    </div>
                    <Link
                      to={`/posts/${post.id}`}
                      className="font-medium text-indigo-700 hover:text-indigo-900"
                    >
                      Read →
                    </Link>
                  </div>
                </motion.article>
              )
            })}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <nav
              aria-label="Feed pagination"
              className="mt-10 pt-6 border-t border-[#E7E2D8] flex items-center justify-between text-sm"
            >
              <span className="text-xs text-[#5B6475]">
                Page {page} of {totalPages} ({total} {total === 1 ? 'story' : 'stories'})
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

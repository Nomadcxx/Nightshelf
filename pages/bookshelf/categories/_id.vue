<template>
  <div class="pb-6">
    <div class="flex items-center gap-2 pl-6 pr-2">
      <p class="flex-1 text-lg text-on-surface-variant">{{ books.length === 1 ? $strings.LabelOneBook : $getString('LabelBooksCount', [$formatNumber(books.length)]) }}</p>
      <ui-icon-btn borderless :aria-label="$strings.ButtonSortLibrary" icon="sort" @click="showSort = true" />
    </div>
    <p v-if="isUnsorted" class="px-6 pb-3 text-on-surface-variant">{{ $strings.MessageUnsortedBooks }}</p>
    <ui-facet-strip v-if="facets.length" :aria-label="$strings.LabelCategories" :items="facets" :value="topic" @select="(value) => replaceQuery({ topic: value })" />

    <ui-state-message v-if="viewState !== 'ready' && !books.length" :state="viewState" @retry="loadCategories({ force: true })" />
    <ui-state-message v-else-if="!books.length" state="empty" />

    <div ref="grid" class="ns-category-grid" :style="{ gridTemplateColumns: `repeat(${columns}, ${width}px)` }">
      <div v-for="(book, index) in shownBooks" :key="book.id" :style="{ height: `${height + 84}px` }">
        <cards-lazy-book-card :index="index" :book-mount="withDownload(book)" :width="width" :height="height" :book-cover-aspect-ratio="aspectRatio" />
      </div>
    </div>
    <div v-if="shownBooks.length < books.length" ref="more" class="h-1" />

    <modals-dialog v-model="showSort" :title="$strings.ButtonSortLibrary" :items="sortOptions" :selected="sort" @action="chooseSort" />
  </div>
</template>

<script>
import categoryEntries from '@/mixins/categoryEntries'
import { UNSORTED, topicsIn } from '@/utils/categories'
import { shelfColumns } from '@/utils/shelfEntities'

const STEP = 60
const EDGE = 16
const GAP = 12
const field = (name) => (a, b) => (a.media.metadata[name] || '').localeCompare(b.media.metadata[name] || '', undefined, { numeric: true, sensitivity: 'base' })
/** Books arrive newest first, so that order needs no sorting. */
const ORDER = { added: null, title: field('titleIgnorePrefix'), author: field('authorNameLF') }

export default {
  mixins: [categoryEntries],
  data() {
    return { limit: STEP, gridWidth: 0, showSort: false, downloads: null }
  },
  computed: {
    categoryId() {
      return this.$route.params.id
    },
    isUnsorted() {
      return this.categoryId === UNSORTED
    },
    // Both live in the address, so Back from a book finds the list as it was.
    topic() {
      return this.$route.query.topic || 'all'
    },
    sort() {
      return this.$route.query.sort || 'added'
    },
    sortOptions() {
      return [
        { value: 'added', text: this.$strings.LabelRecentlyAdded },
        { value: 'title', text: this.$strings.LabelTitle },
        { value: 'author', text: this.$strings.LabelAuthor }
      ]
    },
    facets() {
      const topics = topicsIn(this.entries, this.categoryId)
      return topics.length ? [{ value: 'all', label: this.$strings.LabelAll }, ...topics.map(({ id, name }) => ({ value: id, label: name }))] : []
    },
    books() {
      const id = this.topic === 'all' ? this.categoryId : `${this.categoryId}/${this.topic}`
      const books = this.entries.filter((entry) => entry.categories.includes(id)).map((entry) => entry.item)
      return ORDER[this.sort] ? books.sort(ORDER[this.sort]) : books
    },
    shownBooks() {
      return this.gridWidth && this.downloads ? this.books.slice(0, this.limit) : []
    },
    aspectRatio() {
      return this.$store.getters['libraries/getBookCoverAspectRatio']
    },
    layout() {
      return shelfColumns(this.gridWidth || 360, { edge: EDGE, gap: GAP })
    },
    columns() {
      return this.layout.columns
    },
    width() {
      return this.layout.width
    },
    height() {
      return this.aspectRatio === 1 ? this.width : this.width * 1.6
    }
  },
  watch: {
    shownBooks() {
      this.$nextTick(this.watchEnd)
    }
  },
  methods: {
    /** A downloaded book shows its mark, and opens without a connection. */
    withDownload(book) {
      const localLibraryItem = this.downloads.get(book.id)
      return localLibraryItem ? { ...book, localLibraryItem } : book
    },
    replaceQuery(change) {
      this.limit = STEP
      this.scroller().scrollTop = 0
      this.$router.replace({ query: { ...this.$route.query, ...change } })
    },
    chooseSort(sort) {
      this.showSort = false
      this.replaceQuery({ sort })
    },
    /** Observed afresh after each step, so a tall screen keeps filling until the end is out of view. */
    watchEnd() {
      this.observer.disconnect()
      if (this.$refs.more) this.observer.observe(this.$refs.more)
    },
    measure() {
      this.gridWidth = this.$refs.grid?.clientWidth || 0
    },
    scroller() {
      return document.getElementById('bookshelf-wrapper')
    }
  },
  created() {
    const last = this.$store.state.lastBookshelfScrollData.category
    // Everything down to where the reader was has to exist before it can be scrolled to.
    this.returnTo = last?.path === this.$route.fullPath ? last : null
    if (this.returnTo) this.limit = this.returnTo.limit
  },
  async mounted() {
    this.path = this.$route.fullPath
    this.observer = new IntersectionObserver(([end]) => end.isIntersecting && (this.limit += STEP), { root: this.scroller(), rootMargin: '800px' })
    this.resizeObserver = new ResizeObserver(this.measure)
    this.resizeObserver.observe(this.$refs.grid)
    this.measure()
    const local = await this.$db.getLocalLibraryItems('book').catch(() => [])
    if (this._isDestroyed) return
    this.downloads = new Map((local || []).map((item) => [item.libraryItemId, item]))
    this.$nextTick(() => {
      if (this.returnTo) this.scroller().scrollTop = this.returnTo.scrollTop
      this.watchEnd()
    })
  },
  updated() {
    if (this.$route.name === 'bookshelf-categories-id') this.path = this.$route.fullPath
  },
  beforeDestroy() {
    this.observer.disconnect()
    this.resizeObserver.disconnect()
    this.$store.commit('setLastBookshelfScrollData', { name: 'category', path: this.path, scrollTop: this.scroller()?.scrollTop || 0, limit: this.limit })
  }
}
</script>

<style>
.ns-category-grid {
  display: grid;
  gap: 0 12px;
  padding: 8px 16px 0;
}
/* Covers off screen cost nothing to lay out or paint. */
.ns-category-grid > div {
  content-visibility: auto;
}
</style>

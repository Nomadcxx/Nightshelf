<template>
  <div class="px-3 pt-2 pb-6">
    <ui-state-message v-if="viewState !== 'ready' && !tiles.length" :state="viewState" :title-key="viewState === 'empty' ? 'MessageNoCategories' : null" @retry="loadCategories({ force: true })" />
    <ul class="ns-categories">
      <li v-for="tile in tiles" :key="tile.id">
        <nuxt-link :to="`/bookshelf/categories/${tile.id}`" class="ns-category ns-press" :style="tile.colors">
          <span class="ns-category__name">{{ tile.name }}</span>
          <span class="ns-category__count">{{ tile.count === 1 ? $strings.LabelOneBook : $getString('LabelBooksCount', [$formatNumber(tile.count)]) }}</span>
          <span class="ns-category__covers" aria-hidden="true">
            <img v-for="cover in tile.covers" :key="cover.id" :src="$store.getters['globals/getLibraryItemCoverSrc'](cover)" alt="" loading="lazy" decoding="async" />
          </span>
        </nuxt-link>
      </li>
    </ul>
  </div>
</template>

<script>
import categoryEntries from '@/mixins/categoryEntries'
import { getCategory, summarize } from '@/utils/categories'
import { tone } from '@/utils/themes'

const colorsFor = (color) => ({ backgroundColor: `rgb(${tone(color, 0.36, 0.1).join(' ')})`, color: `rgb(${tone(color, 0.96, 0.02).join(' ')})` })

export default {
  mixins: [categoryEntries],
  computed: {
    tiles() {
      return summarize(this.entries).map((summary) => {
        const category = getCategory(summary.id)
        return { ...summary, name: category ? category.name : this.$strings.LabelUnsorted, colors: category ? colorsFor(category.color) : null }
      })
    }
  },
  watch: {
    tiles: {
      immediate: true,
      handler(tiles) {
        // After the heading above is up, which on a first visit is after this.
        this.$nextTick(() => this.$eventBus.$emit('bookshelf-total-entities', tiles.filter((tile) => getCategory(tile.id)).length))
      }
    }
  }
}
</script>

<style>
.ns-categories {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(164px, 1fr));
  gap: 8px;
}
.ns-category {
  position: relative;
  display: flex;
  flex-direction: column;
  height: 164px;
  padding: 14px 16px;
  overflow: hidden;
  border-radius: 28px;
  background-color: rgb(var(--md-surface-container-high));
}
.ns-category__name {
  font-size: 1.125rem;
  font-weight: 800;
  letter-spacing: -0.01em;
  line-height: 1.15;
  text-wrap: balance;
}
.ns-category__count {
  margin-top: 4px;
  font-size: 0.875rem;
  font-weight: 600;
  opacity: 0.85;
}
/* Two books standing on the tile's lower edge, as if on a shelf below it. */
.ns-category__covers {
  position: absolute;
  right: 14px;
  bottom: -18px;
  display: flex;
  flex-direction: row-reverse;
  align-items: flex-end;
}
.ns-category__covers img {
  width: 88px;
  height: 88px;
  border-radius: 16px;
  object-fit: cover;
}
.ns-category__covers img + img {
  width: 72px;
  height: 72px;
  margin-right: -20px;
  opacity: 0.75;
}
.ns-category__covers img:first-child {
  z-index: 1;
}
</style>

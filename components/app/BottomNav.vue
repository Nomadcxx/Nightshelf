<template>
  <nav class="ns-nav" :style="colors" :aria-label="$strings.LabelNavigation">
    <nuxt-link v-for="item in items" :key="item.to" :to="item.to" class="ns-nav__item" :class="{ 'is-active': item.active }" :aria-current="item.active ? 'page' : null">
      <span class="ns-nav__pill">
        <ui-icon :name="item.icon" :fill="item.active" :size="24" />
        <span class="ns-nav__label">{{ item.text }}</span>
      </span>
      <span v-if="item.badge" class="ns-nav__badge" :aria-label="$getString('MessageDownloading', [item.badge])">{{ item.badge }}</span>
    </nuxt-link>
  </nav>
</template>

<script>
import { schemeVars } from '@/utils/coverScheme'

export default {
  computed: {
    colors() {
      return schemeVars(this.$store.getters['globals/screenScheme'])
    },
    downloading() {
      return this.$store.state.globals.itemDownloads.length
    },
    section() {
      const name = this.$route.name || ''
      if (name === 'bookshelf' || name === 'index') return 'home'
      if (name.startsWith('bookshelf') || /^(item|collection|playlist)/.test(name)) return 'library'
      if (name === 'search') return 'search'
      if (name.startsWith('download') || name.startsWith('localMedia')) return 'downloads'
      return 'more'
    },
    items() {
      const items = [
        { id: 'home', to: '/bookshelf', icon: 'home', text: this.$strings.ButtonHome },
        { id: 'library', to: '/bookshelf/library', icon: 'library_books', text: this.$strings.ButtonLibrary },
        { id: 'search', to: '/search', icon: 'search', text: this.$strings.ButtonSearch },
        { id: 'downloads', to: '/downloads', icon: 'download', text: this.$strings.HeaderDownloads, badge: this.downloading },
        { id: 'more', to: '/more', icon: 'more_horiz', text: this.$strings.ButtonMore }
      ]
      return items.map((item) => ({ ...item, active: item.id === this.section }))
    }
  }
}
</script>

<style>
.ns-nav {
  flex: none;
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  align-items: center;
  height: calc(80px + env(safe-area-inset-bottom));
  padding: 0 4px env(safe-area-inset-bottom);
  background-color: rgb(var(--md-surface-container));
  transition: background-color var(--motion-ui) linear;
}
.ns-nav__item {
  position: relative;
  -webkit-tap-highlight-color: transparent;
}
.ns-nav__pill {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  height: 60px;
  color: rgb(var(--md-on-surface-variant));
  border-radius: 999px;
}
.ns-nav__label {
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 0.75rem;
  font-weight: 600;
  line-height: 1.2;
}
.ns-nav__item.is-active .ns-nav__pill {
  background-color: rgb(var(--md-secondary-container));
  color: rgb(var(--md-primary));
}
.ns-nav__item.is-active .ns-nav__label {
  font-weight: 800;
}
.ns-nav__badge {
  position: absolute;
  top: 4px;
  left: calc(50% + 6px);
  min-width: 20px;
  height: 20px;
  padding: 0 5px;
  border-radius: 999px;
  background-color: rgb(var(--md-tertiary));
  color: rgb(var(--md-on-tertiary));
  font-size: 0.75rem;
  font-weight: 700;
  line-height: 20px;
  text-align: center;
}
@media (orientation: landscape) and (max-height: 600px) {
  .ns-nav {
    height: calc(60px + env(safe-area-inset-bottom));
  }
  .ns-nav__pill {
    flex-direction: row;
    gap: 8px;
    height: 48px;
  }
}
</style>

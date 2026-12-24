import { getCoverKeyColors } from '@/utils/coverColors'
import { coverScheme, schemeVars } from '@/utils/coverScheme'
import { THEMES, migrateTheme } from '@/utils/themes'

/**
 * Colours for a screen built on one book's cover. The component supplies
 * `coverColorUrl`; it gets `fieldVars` and `deckVars` to bind as styles. Until a
 * cover has been read, or when it cannot be, the theme's own surfaces are used.
 */
export default {
  data() {
    return { coverKey: null }
  },
  computed: {
    coverSchemes() {
      const theme = THEMES[migrateTheme(this.$store.state.globals.theme)].roles
      // With no cover the field is the theme's raised surface, so the two halves still separate.
      return this.coverKey ? coverScheme(this.coverKey, theme) : { field: { ...theme, surface: theme['surface-container-high'] }, deck: theme }
    },
    fieldVars() {
      // `--ns-below` is what the wave edge between the two halves fills with.
      return { ...schemeVars(this.coverSchemes.field), '--ns-below': `rgb(${this.coverSchemes.deck.surface.join(' ')})` }
    },
    deckVars() {
      return schemeVars(this.coverSchemes.deck)
    }
  },
  watch: {
    coverColorUrl: {
      immediate: true,
      async handler(url) {
        const key = await getCoverKeyColors(this, url)
        if (url === this.coverColorUrl) this.coverKey = key
      }
    }
  }
}

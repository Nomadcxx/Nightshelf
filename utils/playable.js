/**
 * What to send with `play-item` for a book or episode as a list holds it. A
 * downloaded copy is always the one played, with the server's ids beside it so
 * progress still syncs.
 */
export function playPayload(entity) {
  const item = entity.libraryItem || entity
  const episode = entity.recentEpisode || null
  const local = item.isLocal ? item : item.localLibraryItem || null
  const serverItemId = item.isLocal ? item.libraryItemId || null : item.id
  if (!local) return { libraryItemId: item.id, episodeId: episode?.id || null }

  if (!episode) return { libraryItemId: local.id, episodeId: null, serverLibraryItemId: serverItemId }
  const localEpisode = item.isLocal ? episode : (local.media?.episodes || []).find((ep) => ep.serverEpisodeId === episode.id)
  // The podcast is on the device but this episode is not.
  if (!localEpisode) return { libraryItemId: item.id, episodeId: episode.id }
  return {
    libraryItemId: local.id,
    episodeId: localEpisode.id,
    serverLibraryItemId: serverItemId,
    serverEpisodeId: item.isLocal ? episode.serverEpisodeId || null : episode.id
  }
}

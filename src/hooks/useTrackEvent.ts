import { useCallback } from 'react';
import { api } from '../lib/api';

export function useTrackEvent() {
  const trackEvent = useCallback(
    async (
      eventType: 'page_view' | 'search' | 'track_play' | 'lore_read' | 'theory_vote' | 'collection_create' | 'felt_state_click' | 'share' | 'news_read',
      entityType?: 'album' | 'track' | 'lore' | 'theory' | 'artist' | 'news' | 'felt_state',
      entityId?: string,
      metadata?: Record<string, any>
    ) => {
      try {
        await api.logEvent(eventType, entityType, entityId, metadata);
      } catch (err) {
        // Silent catch for telemetry
      }
    },
    []
  );

  return { trackEvent };
}

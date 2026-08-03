import React from 'react';

interface SpotifyOpenWebPlayerProps {
  title: string;
  artistName: string;
  spotifyId?: string;
  type?: 'track' | 'album' | 'playlist' | 'search';
  compact?: boolean;
  audioUrl?: string;
}

export const SpotifyOpenWebPlayer: React.FC<SpotifyOpenWebPlayerProps> = () => {
  return null;
};


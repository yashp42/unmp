import React from 'react';

interface SpotifyForkModalProps {
  isOpen: boolean;
  onClose: () => void;
  playlistTitle: string;
  trackIds: string[];
  trackNames?: string[];
  vibeId?: string;
  albumId?: string;
}

export const SpotifyForkModal: React.FC<SpotifyForkModalProps> = () => {
  return null;
};

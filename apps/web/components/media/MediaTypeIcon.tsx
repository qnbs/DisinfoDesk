import React from 'react';
import { Book, Drama, Eye, ExternalLink, Film, Gamepad2, Headphones, LayoutGrid, MessagesSquare, Play, Tv, Video, type LucideIcon } from 'lucide-react';
import type { MediaType } from '../../types';

const ICONS: Record<MediaType, LucideIcon> = {
  MOVIE: Film,
  SERIES: Tv,
  BOOK: Book,
  COMIC: MessagesSquare,
  GAME: Gamepad2,
  AUDIO: Headphones,
  DOCUMENTARY: Video,
  HOAX: Drama,
  VIDEO: Play,
  ARTICLE: ExternalLink,
  IMAGE: Eye,
};

/** An imported item can have a type that the app does not know. */
export const MediaTypeIcon: React.FC<{ type: MediaType; size?: number }> = ({ type, size = 16 }) =>
  React.createElement(ICONS[type] ?? LayoutGrid, { size, 'aria-hidden': true });

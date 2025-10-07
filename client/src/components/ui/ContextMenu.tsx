import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Play, 
  Heart, 
  Plus, 
  Share, 
  Download, 
  MoreHorizontal,
  ListPlus,
  Radio,
  ExternalLink
} from 'lucide-react';
import { Button } from './button';

interface ContextMenuItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
  divider?: boolean;
}

interface ContextMenuProps {
  items: ContextMenuItem[];
  trigger?: React.ReactNode;
  className?: string;
}

export const ContextMenu: React.FC<ContextMenuProps> = ({
  items,
  trigger,
  className = ''
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const menuRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLDivElement>(null);

  const handleTriggerClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (isOpen) {
      setIsOpen(false);
      return;
    }

    const rect = triggerRef.current?.getBoundingClientRect();
    if (rect) {
      setPosition({
        x: rect.right,
        y: rect.top
      });
    }
    setIsOpen(true);
  };

  const handleItemClick = (item: ContextMenuItem) => {
    if (!item.disabled) {
      item.onClick();
      setIsOpen(false);
    }
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        menuRef.current && 
        !menuRef.current.contains(event.target as Node) &&
        triggerRef.current &&
        !triggerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleEscape);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isOpen]);

  return (
    <div className={`relative ${className}`}>
      <div ref={triggerRef} onClick={handleTriggerClick}>
        {trigger || (
          <Button
            variant="ghost"
            size="sm"
            className="text-gray-400 hover:text-white"
          >
            <MoreHorizontal className="w-4 h-4" />
          </Button>
        )}
      </div>

      <AnimatePresence>
        {isOpen && (
          <>
            {/* Backdrop */}
            <div className="fixed inset-0 z-40" />
            
            {/* Menu */}
            <motion.div
              ref={menuRef}
              initial={{ opacity: 0, scale: 0.95, y: -10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: -10 }}
              transition={{ duration: 0.15 }}
              className="fixed z-50 bg-gray-800 border border-gray-700 rounded-lg shadow-xl py-2 min-w-[200px]"
              style={{
                left: Math.min(position.x, window.innerWidth - 220),
                top: Math.min(position.y, window.innerHeight - (items.length * 40 + 20))
              }}
            >
              {items.map((item, index) => (
                <React.Fragment key={item.id}>
                  {item.divider && index > 0 && (
                    <div className="h-px bg-gray-700 my-1" />
                  )}
                  <button
                    onClick={() => handleItemClick(item)}
                    disabled={item.disabled}
                    className={`w-full px-4 py-2 text-left flex items-center space-x-3 hover:bg-gray-700 transition-colors ${
                      item.disabled 
                        ? 'text-gray-500 cursor-not-allowed' 
                        : 'text-white hover:text-green-400'
                    }`}
                  >
                    <span className="w-4 h-4 flex-shrink-0">
                      {item.icon}
                    </span>
                    <span className="text-sm">{item.label}</span>
                  </button>
                </React.Fragment>
              ))}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
};

// Predefined context menu configurations
export const createSongContextMenu = (
  song: any,
  isLiked: boolean,
  onPlay: () => void,
  onLike: () => void,
  onAddToPlaylist: () => void,
  onShare: () => void
): ContextMenuItem[] => [
  {
    id: 'play',
    label: 'Play now',
    icon: <Play className="w-4 h-4" />,
    onClick: onPlay
  },
  {
    id: 'like',
    label: isLiked ? 'Remove from liked songs' : 'Add to liked songs',
    icon: <Heart className={`w-4 h-4 ${isLiked ? 'fill-current text-green-500' : ''}`} />,
    onClick: onLike
  },
  {
    id: 'add-to-playlist',
    label: 'Add to playlist',
    icon: <ListPlus className="w-4 h-4" />,
    onClick: onAddToPlaylist,
    divider: true
  },
  {
    id: 'radio',
    label: 'Go to song radio',
    icon: <Radio className="w-4 h-4" />,
    onClick: () => console.log('Go to radio for:', song.title)
  },
  {
    id: 'share',
    label: 'Share',
    icon: <Share className="w-4 h-4" />,
    onClick: onShare,
    divider: true
  },
  {
    id: 'view-artist',
    label: 'View artist',
    icon: <ExternalLink className="w-4 h-4" />,
    onClick: () => window.open(`/artist/${song.artist._id}`, '_blank')
  },
  {
    id: 'view-album',
    label: 'View album',
    icon: <ExternalLink className="w-4 h-4" />,
    onClick: () => window.open(`/album/${song.album?._id}`, '_blank'),
    disabled: !song.album
  }
];

export const createAlbumContextMenu = (
  album: any,
  onPlay: () => void,
  onAddToPlaylist: () => void,
  onShare: () => void
): ContextMenuItem[] => [
  {
    id: 'play',
    label: 'Play album',
    icon: <Play className="w-4 h-4" />,
    onClick: onPlay
  },
  {
    id: 'add-to-playlist',
    label: 'Add to playlist',
    icon: <ListPlus className="w-4 h-4" />,
    onClick: onAddToPlaylist,
    divider: true
  },
  {
    id: 'share',
    label: 'Share album',
    icon: <Share className="w-4 h-4" />,
    onClick: onShare,
    divider: true
  },
  {
    id: 'view-artist',
    label: 'View artist',
    icon: <ExternalLink className="w-4 h-4" />,
    onClick: () => window.open(`/artist/${album.artist._id}`, '_blank')
  }
];

export const createArtistContextMenu = (
  artist: any,
  isFollowing: boolean,
  onFollow: () => void,
  onShare: () => void
): ContextMenuItem[] => [
  {
    id: 'follow',
    label: isFollowing ? 'Unfollow' : 'Follow',
    icon: <Plus className="w-4 h-4" />,
    onClick: onFollow
  },
  {
    id: 'radio',
    label: 'Go to artist radio',
    icon: <Radio className="w-4 h-4" />,
    onClick: () => console.log('Go to radio for:', artist.name)
  },
  {
    id: 'share',
    label: 'Share artist',
    icon: <Share className="w-4 h-4" />,
    onClick: onShare,
    divider: true
  }
];
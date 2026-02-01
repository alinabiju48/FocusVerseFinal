
export enum StudyMode {
  IDLE = 'IDLE',
  ALONE = 'ALONE',
  FRIENDS = 'FRIENDS',
  EXPLORE = 'EXPLORE'
}

export interface User {
  id: string;
  name: string;
  avatar: string;
}

// Added ChatMessage interface to fix the import error in Chat.tsx
export interface ChatMessage {
  id: string;
  sender: User;
  text: string;
  timestamp: Date;
  isAi?: boolean;
}

export enum AmbianceType {
  NONE = 'none',
  COZY_ROOM = 'cozy_room',
  LIBRARY = 'library',
  COFFEE_SHOP = 'coffee_shop',
  RAIN = 'rain',
  FOREST = 'forest'
}

export interface AmbianceConfig {
  type: AmbianceType;
  imageUrl: string;
  label: string;
}

export enum SoundType {
  NONE = 'none',
  BROWN_NOISE = 'brown_noise',
  RAIN = 'rain',
  CAFE = 'cafe',
  LOFI = 'lofi',
  BIRDS = 'birds'
}

export interface SoundConfig {
  type: SoundType;
  audioUrl: string;
  label: string;
  icon: string;
}

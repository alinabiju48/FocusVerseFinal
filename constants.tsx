
import { AmbianceConfig, AmbianceType, SoundConfig, SoundType } from './types';

export const AMBIANCE_OPTIONS: AmbianceConfig[] = [
  {
    type: AmbianceType.COZY_ROOM,
    imageUrl: 'https://images.unsplash.com/photo-1540518614846-7eded433c457?auto=format&fit=crop&q=80&w=1920',
    label: 'Cozy Bedroom'
  },
  {
    type: AmbianceType.LIBRARY,
    imageUrl: 'https://images.unsplash.com/photo-1507842217343-583bb7270b66?auto=format&fit=crop&q=80&w=1920',
    label: 'Quiet Library'
  },
  {
    type: AmbianceType.COFFEE_SHOP,
    imageUrl: 'https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&q=80&w=1920',
    label: 'Cafe Vibes'
  },
  {
    type: AmbianceType.RAIN,
    imageUrl: 'https://images.unsplash.com/photo-1515694346937-94d85e41e6f0?auto=format&fit=crop&q=80&w=1920',
    label: 'Rainy Window'
  },
  {
    type: AmbianceType.FOREST,
    imageUrl: 'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&q=80&w=1920',
    label: 'Forest Peace'
  }
];

export const SOUND_OPTIONS: SoundConfig[] = [
  {
    type: SoundType.LOFI,
    label: 'Study Lo-Fi',
    icon: '🎧',
    audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3'
  },
  {
    type: SoundType.RAIN,
    label: 'Heavy Rain',
    icon: '🌧️',
    audioUrl: 'https://assets.mixkit.co/active_storage/sfx/2513/2513-preview.mp3'
  },
  // {
  //   type: SoundType.CAFE,
  //   label: 'Cozy Cafe',
  //   icon: '☕',
  //   audioUrl: 'https://assets.mixkit.co/active_storage/sfx/2571/2571-preview.mp3'
  // },
  {
    type: SoundType.BROWN_NOISE,
    label: 'Brown Noise',
    icon: '🎚️',
    audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3'
  },
  {
    type: SoundType.BIRDS,
    label: 'Morning Birds',
    icon: '🐦',
    audioUrl: 'https://assets.mixkit.co/active_storage/sfx/2437/2437-preview.mp3'
  }
];

export const MOCK_COURSES = [
  { id: 'CS101', name: 'Intro to Computer Science', rooms: 3 },
  { id: 'BIO202', name: 'Molecular Biology', rooms: 1 },
  { id: 'MATH301', name: 'Advanced Calculus', rooms: 5 },
  { id: 'HIST110', name: 'World History', rooms: 2 },
  { id: 'PSYCH101', name: 'Intro to Psychology', rooms: 8 },
];

export const MOCK_FRIENDS = [
  { id: 'u1', name: 'Alex', avatar: 'https://picsum.photos/seed/alex/100' },
  { id: 'u2', name: 'Sam', avatar: 'https://picsum.photos/seed/sam/100' },
  { id: 'u3', name: 'Jordan', avatar: 'https://picsum.photos/seed/jordan/100' },
];

export type DreamSound = {
  id: string;
  name: string;
  icon: string;
  source: number;
};

export const DREAM_SOUNDS: DreamSound[] = [
  {
    id: 'rain',
    name: 'Rain',
    icon: '☁️',
    source: require('../assets/sounds/rain.mp3'),
  },
  {
    id: 'ocean',
    name: 'Ocean',
    icon: '🌊',
    source: require('../assets/sounds/ocean.mp3'),
  },
  {
    id: 'wind',
    name: 'Wind',
    icon: '🍃',
    source: require('../assets/sounds/wind.mp3'),
  },
  {
    id: 'forest',
    name: 'Forest',
    icon: '🌲',
    source: require('../assets/sounds/forest.mp3'),
  },
  {
    id: 'fireplace',
    name: 'Fireplace',
    icon: '🔥',
    source: require('../assets/sounds/fireplace.mp3'),
  },
  {
    id: 'thunderstorm',
    name: 'Thunderstorm',
    icon: '⛈️',
    source: require('../assets/sounds/thunderstorm.mp3'),
  },
  {
    id: 'cafe',
    name: 'Cafe',
    icon: '☕',
    source: require('../assets/sounds/cafe.mp3'),
  },
];

// Headset specs, also shown in the README table. Resolution is per eye; FOV is horizontal, for both eyes.
// overlap: measured binocular overlap in degrees, used to work out the FOV of one eye (see app.js).
// center: the maker's own pixels per degree at the center of the lens, where published.
// Hz is the highest rate a user can pick, experimental modes included (see README).
// Ordered best to worst by sharpness (center PPD, else average; rounded); ties go to higher resolution.
const HEADSETS = [
  // Center figure is for the 57 PPD lens.
  { id: 'crystal-super', name: 'Pimax Crystal Super', w: 3840, h: 3840, fov: 106, hz: 90, center: 57 },
  { id: 'vision-pro', name: 'Apple Vision Pro', w: 3660, h: 3200, fov: 100, hz: 120 },
  { id: 'galaxy-xr', name: 'Samsung Galaxy XR', w: 3552, h: 3840, fov: 109, hz: 90 },
  { id: 'meta-vr-glasses', name: 'Meta VR Glasses', w: 2412, h: 2288, fov: 70, hz: 120, center: 37 },
  // 90 Hz renders at 1920 × 1920 and upscales; full resolution needs 75 Hz (see README).
  { id: 'beyond-2', name: 'Bigscreen Beyond 2', w: 2560, h: 2560, fov: 108, hz: 90 },
  { id: 'quest-3', name: 'Meta Quest 3', w: 2064, h: 2208, fov: 110, hz: 207, overlap: 80, center: 25 },
  { id: 'pico-4-ultra', name: 'PICO 4 Ultra', w: 2160, h: 2160, fov: 104, hz: 90 },
  { id: 'steam-frame', name: 'Valve Steam Frame', w: 2160, h: 2160, fov: 110, hz: 144 },
  { id: 'psvr2', name: 'PlayStation VR2', w: 2000, h: 2040, fov: 110, hz: 120 },
  { id: 'quest-3s', name: 'Meta Quest 3S', w: 1832, h: 1920, fov: 96, hz: 120, overlap: 90, center: 20 },
  { id: 'index', name: 'Valve Index', w: 1440, h: 1600, fov: 108, hz: 144, overlap: 86 },
  // Legacy headsets from 2016, for comparing an old headset with new ones.
  { id: 'rift-cv1', name: 'Oculus Rift CV1', w: 1080, h: 1200, fov: 90, hz: 90 },
  { id: 'vive', name: 'HTC Vive', w: 1080, h: 1200, fov: 110, hz: 90 },
];

// 20/20 vision resolves 1 arcminute = 60 pixels per degree. Binocular human FOV ≈ 200°.
const REFERENCE = { id: 'eye', name: '20/20 Vision', ppd: 60, fov: 200, hz: 0 };

// Native panel resolution and diagonal (inches), used to work out real pixel size.
// Ordered smallest to biggest within each picker group; ties go to lower resolution.
// detect: false means another entry has the same resolution and is the better guess when detecting the screen.
// scaled: macOS "looks like" sizes (CSS px) besides half the native resolution, so a scaled MacBook is still recognised.
const DISPLAYS = [
  { id: 'mba13', name: 'MacBook Air 13″', w: 2560, h: 1664, diag: 13.6, scaled: [[1024, 666], [1470, 956], [1710, 1112]] },
  { id: 'mbp14', name: 'MacBook Pro 14″', w: 3024, h: 1964, diag: 14.2, scaled: [[1024, 665], [1147, 745], [1312, 852], [1800, 1169]] },
  { id: 'mba15', name: 'MacBook Air 15″', w: 2880, h: 1864, diag: 15.3, scaled: [[1280, 828], [1710, 1107]] },
  { id: 'mbp16', name: 'MacBook Pro 16″', w: 3456, h: 2234, diag: 16.2, scaled: [[1312, 848], [1496, 967], [2056, 1329]] },
  { id: 'imac24', name: 'iMac 24″', w: 4480, h: 2520, diag: 23.5 },
  { id: 'studio', name: 'Studio Display 27″', w: 5120, h: 2880, diag: 27 },
  { id: 'xdr', name: 'Pro Display XDR 32″', w: 6016, h: 3384, diag: 32 },
  { id: '15-fhd', name: '1080p Laptop 15.6″', w: 1920, h: 1080, diag: 15.6, detect: false },
  { id: '24-fhd', name: '1080p Monitor 24″', w: 1920, h: 1080, diag: 23.8 },
  { id: '27-qhd', name: '1440p Monitor 27″', w: 2560, h: 1440, diag: 27 },
  { id: '27-4k', name: '4K Monitor 27″', w: 3840, h: 2160, diag: 27 },
  { id: '32-4k', name: '4K Monitor 32″', w: 3840, h: 2160, diag: 31.5, detect: false },
];

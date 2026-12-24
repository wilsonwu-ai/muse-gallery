import graph from '../face/minimax_h3_face_motion_mesh_guide_v1.0.json' with { type: 'json' };
export const weight = (size) => 'minimax_h3_face_motion_v1.0_ref2va_fro98_' + size + 'p.safetensors';
export function configure({ size, people, guide, prompt, strength, video, ref1, ref2 }) {
  const copy = JSON.parse(JSON.stringify(graph));
  const widgets = (id) => copy.nodes.find((n) => n.id === id).widgets_values;
  const mode = size === 384 ? 'per_person' : 'gnm_studio';
  widgets(994)[4] = mode;
  widgets(994)[11] = '{}'; // discard the upstream picker's selections for its sample clip
  // Since MFM added max_people, its widget follows the landmarks selector.
  widgets(994).splice(24, 1, people, 'head_only', 'full', 'edge_xxs', false, '');
  // Only the picker supports per_person. Its palette overrides this renderer.
  widgets(895)[5] = size === 384 ? 'silky_blue' : 'gnm_studio';
  widgets(1009)[0] = weight(size);
  widgets(1009)[1] = strength;
  widgets(901)[0] = people === 2;
  widgets(979)[0] = guide !== 'black';
  widgets(984)[0] = guide === 'cutout';
  widgets(883)[0] = prompt;
  widgets(349)[0] = ref1 || 'portrait-1.jpg';
  widgets(903)[0] = ref2 || 'portrait-2.jpg';
  widgets(320).video = video || 'motion.mp4';
  widgets(320).videopreview.params.filename = widgets(320).video;
  return copy;
}

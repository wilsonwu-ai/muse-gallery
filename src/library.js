import library from './prompts.json';
import media from './media.json';
import en from '../gym/prompt-en.txt';
import zh from '../gym/prompt-zh.txt';

export const topics = library.topics,
  repo = library.repoUrl;
export const specials = [
  {
    slug: 'gym',
    modelName: 'Muse Video 2',
    kind: 'video',
    w: 720,
    h: 1280,
    ratio: '9:16',
    duration: 30,
    titleEn: 'Gym Partner POV',
    titleZh: '健身搭子第一视角',
    tagsEn: ['Fitness', 'Vlog', 'POV'],
    tagsZh: ['健身', '日常', '第一视角'],
    poster: __HAS_TAKE__ ? 'gym/cover.jpg' : 'gym/references/01.jpg',
    file: __HAS_TAKE__ ? 'gym/new-take.mp4' : 'gym/reference.mp4',
    sourceUrl: 'https://x.com/DeepWhiteAI/status/2135019139454620095',
    promptEn: en,
    promptZh: zh,
    author: '@DeepWhiteAI',
    special: true,
  },
  {
    slug: 'face',
    modelName: 'MiniMax H3',
    kind: 'video',
    w: 3026,
    h: 1408,
    ratio: '3026:1408',
    duration: 10.1,
    titleEn: 'Face Motion v1.0',
    titleZh: 'Face Motion v1.0 表情迁移',
    tagsEn: ['GNM v4', 'ComfyUI', 'LoRA'],
    tagsZh: ['GNM v4', 'ComfyUI', 'LoRA'],
    poster: 'face/poster.jpg',
    file: 'face/reference.mp4',
    sourceUrl: 'https://x.com/Lonely__MH/status/2135361389925650705',
    promptEn:
      'Track the performer’s gaze, jaw and head turns with a GNM v4 mesh. Compare the source, guide, portrait and result, then export the matching ComfyUI workflow.',
    promptZh:
      '利用 GNM v4 网格追踪视线、嘴部动作和头部转动。对比原片、网格、人像和效果，导出对应的 ComfyUI 工作流。',
    author: '@Lonely__MH',
    special: true,
  },
];
const first = [81, 42, 46, 80, 44, 53, 52, 45];
const featuredTitles = [
  ['Car Backseat Selfie and Shy Laugh', '车后座自拍，身体前倾，害羞地笑'],
  ['Golden Hour Hillside Selfie Vlog', '黄金时段山坡漫步自拍Vlog'],
  ['Blue Hour Snow Mountain Portrait', '蓝色时刻雪山电影肖像'],
  ['Window Light Close-Up and Blinks', '窗光 极近距离凝视和眨眼'],
  ['Nine-Tailed Fox and Swordswoman', '九尾白狐向红衣女剑客鞠躬'],
  ['Black Top, One-Take Window Selfie', '穿黑色上衣的女孩用手机一镜到底自拍'],
  ['Warm Smile by Breezy White Curtains', '微风白窗帘的温暖微笑'],
  ['Sequin Dress K-Pop Dance', '金发盘发亮片连衣裙韩流活力舞蹈'],
];
const all = library.prompts.map((p, i) => ({
  ...p,
  ...media[p.slug],
  featured: featuredTitles[first.indexOf(i)],
}));
export const catalog = [
  ...first.map((i) => all[i]),
  ...specials,
  ...all.filter((_, i) => !first.includes(i)),
];
export const standalone = all
  .filter((p) => !p.topicSlug)
  .sort((a, b) => Number(a === all[5]) - Number(b === all[5]));
export const category = (p, lang) => {
  if (p.special) return lang === 'En' ? 'Project' : '项目';
  if (p.personal) return lang === 'En' ? 'My prompts' : '我的提示';
  const idx = topics.findIndex((t) => t.slug === p.topicSlug);
  return (
    [
      ['Fashion', 'Vlog', 'POV', 'Retro', 'Transition', 'Cinema', 'Dance', 'Documentary', 'Period'],
      ['时尚', 'Vlog', '第一视角', '复古', '转场', '电影', '舞蹈', '纪实', '古风'],
    ][+(lang === 'Zh')][idx] || p['tags' + lang][0]
  );
};
export const localized = (p, name, lang) => p[name + lang] || p[name + 'En'] || p[name + 'Zh'] || '';
export const byId = (id) => catalog.find((p) => p.slug === id);
export function download(file, text, type = 'text/plain') {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = file;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {}
  const el = document.createElement('textarea');
  Object.assign(el.style, { position: 'fixed', left: '-1000px', top: '0' });
  el.value = text;
  (document.querySelector('dialog[open]') || document.body).appendChild(el);
  const previous = document.activeElement;
  el.select();
  try {
    return document.execCommand('copy');
  } catch {
    return false;
  } finally {
    el.remove();
    previous?.focus({ preventScroll: true });
  }
}

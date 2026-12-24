import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync, renameSync } from 'node:fs';
import library from '../src/prompts.json' with { type: 'json' };

for (const dir of ['media', 'posters', 'topics']) mkdirSync(dir, { recursive: true });
const results = {};
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
function get(url, path) {
  if (existsSync(path)) return;
  if (new URL(url).hostname !== 'img.museaigen.com') throw Error('Unrecognized media source');
  execFileSync('curl', ['-fsSL', '--retry', '3', '--max-time', '90', url, '-o', path + '.part']);
  renameSync(path + '.part', path);
}
function poster(path, output) {
  execFileSync('ffmpeg', [
    '-hide_banner',
    '-loglevel',
    'error',
    '-y',
    '-i',
    path,
    '-frames:v',
    '1',
    '-vf',
    'scale=840:840:force_original_aspect_ratio=decrease:force_divisible_by=2',
    '-q:v',
    '2',
    output,
  ]);
}
for (const p of library.prompts) {
  const file = 'media/' + p.slug + '.' + p.resultUrl.split('.').at(-1);
  get(p.resultUrl, file);
  const data = JSON.parse(
    execFileSync('ffprobe', [
      '-v',
      'error',
      '-select_streams',
      'v:0',
      '-show_entries',
      'stream=width,height:format=duration',
      '-of',
      'json',
      file,
    ]),
  );
  const { width: w, height: h } = data.streams[0];
  const dur = Number(data.format.duration) || 0;
  const g = gcd(w, h);
  const ratio =
    w / g <= 21 && h / g <= 21
      ? w / g + ':' + h / g
      : Math.abs(w / h - 9 / 16) < 0.005
        ? '9:16'
        : w + ':' + h;
  const thumb = 'posters/' + p.slug + '.jpg';
  poster(file, thumb);
  results[p.slug] = { w, h, ratio, duration: Math.round(dur * 10) / 10, file, poster: thumb };
}
for (const topic of library.topics) {
  const temp = 'topics/' + topic.slug + '.webp';
  get(topic.coverUrl, temp);
  poster(temp, 'topics/' + topic.slug + '.jpg');
}
writeFileSync('src/media.json', JSON.stringify(results, null, 2));
console.log('Prepared', Object.keys(results).length, 'prompts and', library.topics.length, 'covers.');

import { useState, useRef } from 'react';
import { Download, Pause, Play, Volume2, VolumeX, StepForward, StepBack } from 'lucide-react';
import { download } from './library';
import { configure, weight } from './workflow';

const panes = [
  [0, 3026],
  [0, 720],
  [720, 668],
  [1388, 972],
  [2360, 666],
];
function Comparison({ t }) {
  const video = useRef(null);
  const [pane, setPane] = useState(0),
    [playing, play] = useState(false),
    [time, tick] = useState(0),
    [silent, mute] = useState(true);
  const [x, w] = panes[pane];
  const labels = [
    t('All stages', '全部'),
    t('Source', '原片'),
    t('Mesh', '网格'),
    t('Portrait', '参考图'),
    t('Result', '结果'),
  ];
  function seek(next) {
    video.current.currentTime = Math.min(10.125, Math.max(0, next));
    tick(video.current.currentTime);
  }
  function step(n) {
    video.current.pause();
    seek(time + n / 24);
  }
  return (
    <div className="comparison">
      <div className="tabs">
        {labels.map((s, i) => (
          <button key={s} aria-pressed={pane === i} onClick={() => setPane(i)}>
            {s}
          </button>
        ))}
      </div>
      <div className="screen" style={{ '--shape': w / 1408 }}>
        <div
          style={{
            width: 'min(100%, ' + (w / 1408) * 46 + 'dvh)',
            aspectRatio: w + '/1408',
            overflow: 'hidden',
          }}
        >
          <video
            ref={video}
            src="./face/reference.mp4"
            poster="./face/poster.jpg"
            autoPlay
            playsInline
            loop
            muted={silent}
            style={{
              width: (3026 / w) * 100 + '%',
              maxWidth: 'none',
              transform: 'translateX(-' + (x / 3026) * 100 + '%)',
            }}
            onTimeUpdate={(e) => tick(e.currentTarget.currentTime)}
            onPlay={() => play(true)}
            onPause={() => play(false)}
          />
        </div>
      </div>
      <div className="transport">
        <button
          aria-label={playing ? t('Pause', '暂停') : t('Play', '播放')}
          onClick={() => (playing ? video.current.pause() : video.current.play())}
        >
          {playing ? <Pause /> : <Play />}
        </button>
        <button aria-label={t('Previous frame', '上一帧')} onClick={() => step(-1)}>
          <StepBack />
        </button>
        <button aria-label={t('Next frame', '下一帧')} onClick={() => step(1)}>
          <StepForward />
        </button>
        <input
          type="range"
          aria-label={t('Seek', '进度')}
          min="0"
          max="10.125"
          step=".001"
          value={time}
          onChange={(e) => seek(+e.target.value)}
        />
        <span>{time.toFixed(2)}s</span>
        <button
          aria-label={silent ? t('Unmute', '取消静音') : t('Mute', '静音')}
          onClick={() => mute(!silent)}
        >
          {silent ? <VolumeX /> : <Volume2 />}
        </button>
      </div>
    </div>
  );
}

export function Face({ t, p, like, save, share }) {
  const [size, setSize] = useState(384),
    [people, setPeople] = useState(1),
    [guide, setGuide] = useState('cutout'),
    [strength, setStrength] = useState(1);
  const [files, setFiles] = useState({});
  const [prompt, write] = useState(null);
  const base =
    people === 1
      ? t(
          'The performer from Picture 1 sings into a microphone in a rehearsal room. Follow the guide’s gaze, blinks, mouth shapes and head turns. Keep the microphone and room steady.',
          '图一的人在排练室里对着麦克风唱歌。跟随引导视频的视线、眨眼、口型与转头动作，保持麦克风和环境稳定。',
        )
      : t(
          'The person initially on the left matches Picture 1. The person initially on the right matches Picture 2. Each performer follows their own gaze, expressions and mouth movements as they change places.',
          '初始左侧人物对应图一，右侧人物对应图二。两人换位时，各自保持相应的视线、表情和口型。',
        );
  function exportGraph() {
    const graph = configure({ size, people, guide, strength, prompt: prompt?.trim() || base, ...files });
    download(
      'face-motion-' + size + 'p-' + guide + '.json',
      JSON.stringify(graph, null, 2),
      'application/json',
    );
  }
  return (
    <>
      <div className="model">MiniMax H3</div>
      <h2 id="dialog-title">Face Motion v1.0</h2>
      <p className="meta">
        {t('Recorded comparison', '原始演示')} · 10.1s · 24 fps ·{' '}
        <a href={p.sourceUrl} target="_blank" rel="noreferrer">
          @Lonely__MH ↗
        </a>
      </p>
      <div className="split face">
        <div>
          <Comparison t={t} />
          <div className="row">
            {save}
            {like}
            {share}
            <a href="./face/reference.mp4" download>
              {t('Download demo', '下载演示')}
            </a>
          </div>
          <h3>{t('Run in ComfyUI', '在 ComfyUI 中运行')}</h3>
          <ol>
            <li>
              {t(
                'Install the MFM nodes and GNM worker. Open the graph’s Models and downloads note for H3, VAE, text encoder and node dependencies.',
                '安装 MFM 节点和 GNM。打开工作流的模型说明，按需安装 H3、VAE、文本编码器和其他节点。',
              )}
            </li>
            <li>
              {t(
                'Put the selected LoRA in models/loras. Load the exported graph and your own video and portraits. Choose a compatible text encoder and output size.',
                '将 LoRA 放入 models/loras。载入导出的工作流与素材，选择兼容的文本编码器和输出尺寸。',
              )}
            </li>
            <li>
              {t(
                'In Mesh Picker, assign people in portrait order. Check the mesh at blinks and turns before rendering.',
                '在 Mesh Picker 中按参考图顺序选人，渲染前检查眨眼与转头时的网格。',
              )}
            </li>
          </ol>
          <div className="links">
            <a href="https://github.com/alisson-anjos/ComfyUI-MFM" target="_blank" rel="noreferrer">
              MFM nodes ↗
            </a>
            <a
              href="https://huggingface.co/Alissonerdx/Minimax-H3-ComfyUI/blob/main/docs/face-motion.md"
              target="_blank"
              rel="noreferrer"
            >
              {t('Model guide', '模型说明')} ↗
            </a>
            <a href="./face/01_extract_face_mesh.json" download>
              {t('Single mesh', '单人网格')}
            </a>
            <a href="./face/06_multi_person_extract.json" download>
              {t('Multiple faces', '多人网格')}
            </a>
            <a href="./face/05_head_mesh_over_video.json" download>
              {t('Overlay', '网格叠加')}
            </a>
            <a href="./face/minimax_h3_face_motion_mesh_guide_v1.0.json" download>
              {t('Original graph', '原始工作流')}
            </a>
          </div>
        </div>
        <div className="form">
          <h3>{t('Export a ComfyUI workflow', '导出 ComfyUI 工作流')}</h3>
          <p>
            {t(
              'These settings change the exported graph. The player shows the original demo.',
              '下列设置用于导出，播放器展示的是原始演示。',
            )}
          </p>
          <div className="row">
            <label>
              {t('Adapter', '模型版本')}
              <select value={size} onChange={(e) => setSize(+e.target.value)}>
                <option value={384}>384p · 44 MB</option>
                <option value={512}>512p · 28 MB</option>
              </select>
            </label>
            <label>
              {t('People', '人数')}
              <select value={people} onChange={(e) => setPeople(+e.target.value)}>
                <option>1</option>
                <option>2</option>
              </select>
            </label>
          </div>
          <p>
            {size === 384
              ? t(
                  'Per-person mesh. Blue follows Picture 1, red follows Picture 2.',
                  '分色网格。蓝色对应图一，红色对应图二。',
                )
              : t(
                  'Studio blue mesh. Identify each person by starting position in the prompt.',
                  '蓝色网格。请在提示词中用起始位置指定每个人。',
                )}
          </p>
          <label>
            {t('Guide', '引导方式')}
            <select value={guide} onChange={(e) => setGuide(e.target.value)}>
              <option value="cutout">{t('Head Cutout over video', '原视频 + 头部遮罩')}</option>
              <option value="overlay">{t('Mesh over video', '原视频 + 网格')}</option>
              <option value="black">{t('Mesh on black', '黑底网格')}</option>
            </select>
          </label>
          <label>
            {t('LoRA strength', 'LoRA 强度')} · {strength.toFixed(2)}
            <input
              type="range"
              min=".1"
              max="1.5"
              step=".05"
              value={strength}
              onChange={(e) => setStrength(+e.target.value)}
            />
          </label>
          <label>
            {t('Direction', '动作提示')}
            <textarea rows="4" value={prompt ?? base} onChange={(e) => write(e.target.value)} />
          </label>
          <details>
            <summary>{t('Input filenames', '输入文件名')}</summary>
            {['video', 'ref1', ...(people === 2 ? ['ref2'] : [])].map((k, i) => (
              <label key={k}>
                {i ? t('Picture ', '图片 ') + i : t('Video', '视频')}
                <input
                  type="text"
                  placeholder={i ? 'portrait-' + i + '.jpg' : 'motion.mp4'}
                  value={files[k] || ''}
                  onChange={(e) => setFiles({ ...files, [k]: e.target.value.replace(/[/\\]/g, '') })}
                />
              </label>
            ))}
          </details>
          <div className="row">
            <a className="btn" href={'./face/' + weight(size)} download>
              <Download />
              {size}p LoRA
            </a>
            <button className="primary" onClick={exportGraph}>
              <Download />
              {t('Export workflow', '导出工作流')}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

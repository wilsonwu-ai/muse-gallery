# Motion Prompts

[Open the gallery](https://wilsonwu-ai.github.io/muse-gallery/) · [All four sources](https://wilsonwu-ai.github.io/muse-gallery/#guide) · [Gym Partner POV](https://wilsonwu-ai.github.io/muse-gallery/#gym) · [Face Motion](https://wilsonwu-ai.github.io/muse-gallery/#face)

To browse offline, download the repository and open **index.html** in a browser. The gallery, prompt texts, media players and ComfyUI exporter work locally. Keep the media and build folders alongside the HTML file. Nothing in the gallery submits jobs or contains a provider key.

## Browse

- **Explore** opens on the eight examples in the [screen recording](https://x.com/xiaxiaoyubing/status/2135278409286885596). The next two cards are the gym vlog and Face Motion. Both also appear in **Projects**.
- **Collections** includes the [second post’s library](https://x.com/SleepyFishi/status/2135306323135008783). Its 132 entries include nine themed groups and 19 standalone examples.
- Press **/** or select the magnifier to search in English or Chinese. The header switches the interface language. Each prompt has its own language buttons.
- Stars, likes, copy counts and edits are private to the browser profile and origin. The hosted and offline galleries have separate storage. **Data guide** can export this personal data as JSON. Share links from the hosted gallery to open an example on another device.
- **Create prompt** makes a text entry. **Edit a copy** keeps the example media with your own text. It does not generate a new result.

## Gym Partner POV

Open **Projects → Gym Partner POV**. Select **New take** or **Reference** to compare the same part of a scene. The four chapter buttons seek to each clip’s measured cuts. If your browser mutes autoplay, use the player volume button.

[New take](gym/new-take.mp4) · [Reference](gym/reference.mp4) · [English prompt](gym/prompt-en.txt) · [Chinese prompt](gym/prompt-zh.txt) · [Four reference frames](gym/references/)

The new take was rendered once with [Muse Video 2](https://fal.ai/models/meta/muse-video-2/reference-to-video/api), using the Chinese generation instructions in [DeepWhiteAI’s post](https://x.com/DeepWhiteAI/status/2135019139454620095) and four frames from its clip. The prompts in the gallery are reusable adaptations with image assignments. The 30-second output has 720 frames at 24 fps, 720 × 1280 H.264 video and Mandarin AAC audio. The gesture timing varies. It ends on a smile and fade.

## Face Motion

Open **Projects → Face Motion v1.0** to inspect the [recorded demo](https://x.com/Lonely__MH/status/2135361389925650705). Isolate a panel or step through individual frames. The settings export ComfyUI JSON. They have no effect on the recorded sample.

1. Choose a LoRA, person count and guide. The 384p adapter uses per-person pastel colors. The 512p adapter uses studio blue. Set the names of your own consented inputs or replace them in the graph.
2. Download the LoRA and exported workflow, then load the JSON into a compatible ComfyUI environment. Put the adapter in models/loras. The [upstream guide](https://huggingface.co/Alissonerdx/Minimax-H3-ComfyUI/blob/main/docs/face-motion.md) and **Models and downloads** note in the graph list required models and custom nodes. Install [ComfyUI-MFM](https://github.com/alisson-anjos/ComfyUI-MFM) and its GNM worker. Select the text encoder, attention backend and output dimensions for your hardware. The upstream graph defaults to an NVIDIA-specific encoder and square output.
3. Load a motion clip and one or two reference images. Assign the people in Mesh Picker, then review the overlay before rendering. Head Cutout can leave parts of the source hair or face visible. The graph is experimental.

The [face folder](face/) contains the original graph, three smaller MFM examples, two compact fro98 adapters and upstream license notices. The base H3 checkpoints, ComfyUI installation and dependencies are separate. The browser workflow exports were validated structurally. No H3 inference was performed here.

## Sources and development

The [Awesome Muse Prompts snapshot](https://github.com/museaigen/awesome-muse-prompts/tree/cbd4c448810a842ac4a53b82ef4d82ea5e1816de) supplies the bilingual catalog and result URLs. See [Muse license](LICENSE-muse.txt), [interface library notices](build/licenses.txt) and [model asset notices](face/LICENSES.md). Original post links and author credits remain available in the gallery. The Face Motion workflow and weights come from [Alissonerdx’s snapshot](https://huggingface.co/Alissonerdx/Minimax-H3-ComfyUI/tree/54518712e6e2f23a97c048e6f3d7e3a84aa93fb1).

GitHub Pages publishes the root of `main`. Rebuild and commit the updated `build/` files with source changes.

Use Node 22.12 or newer for development. Run `npm ci` to restore packages and `npm run build` to rebuild the browser bundle from src. The optional `npm run preview` server binds to 127.0.0.1 on port 4858. `npm test` checks the file version in headless Chrome. For the server version run `BASE_URL=http://127.0.0.1:4858/ npm test`. The optional `npm run media` uses curl, ffprobe and ffmpeg to fetch missing catalog files and rebuild posters from the local snapshot.

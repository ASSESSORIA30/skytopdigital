// Builds optimised portfolio media from the owner's originals.
//
//   media-src/<slug>/cover.(png|jpg|jpeg|webp)          required — real desktop screenshot/cover
//   media-src/<slug>/mobile-cover.(png|jpg|jpeg|webp)   optional — real mobile screenshot
//   media-src/<slug>/desktop.(mp4|mov|webm|mkv)         optional — real screen recording (desktop)
//   media-src/<slug>/mobile.(mp4|mov|webm|mkv)          optional — real screen recording (mobile)
//   media-src/<slug>/gallery/*.(png|jpg|webp)           optional — more real screenshots
//
// Output: public/projects/<slug>/… (WebP images, WebM VP9 + MP4 H.264 videos without audio, posters)
// and src/content/portfolio-media.json. Usage: npm run media:build [-- <slug>]
//
// Originals are never committed (media-src/ is git-ignored). Review them for personal or
// confidential data BEFORE running this script: blur or crop at the source.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const SRC = 'media-src';
const OUT = 'public/projects';
const MANIFEST = 'src/content/portfolio-media.json';
const only = process.argv[2];

const ff = (args) => execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args], { stdio: 'inherit' });
const probe = (file) => {
  const out = execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0:s=x', file]).toString().trim();
  const [w, h] = out.split('x').map(Number);
  return { width: w, height: h };
};
const find = (dir, base, exts) => exts.map((e) => path.join(dir, `${base}.${e}`)).find((f) => fs.existsSync(f));
const IMG = ['png', 'jpg', 'jpeg', 'webp'];
const VID = ['mp4', 'mov', 'webm', 'mkv'];

/** Resize to a max width, WebP q=82. Returns public path + dimensions. */
function image(input, outFile, maxW) {
  ff(['-i', input, '-vf', `scale='min(${maxW},iw)':-2:flags=lanczos`, '-c:v', 'libwebp', '-quality', '82', '-compression_level', '6', outFile]);
  return { src: '/' + path.relative('public', outFile).split(path.sep).join('/'), ...probe(outFile) };
}

/** Tiny blurred placeholder as a data URL (shown while the cover loads). */
function blur(input, tmp) {
  ff(['-i', input, '-vf', 'scale=24:-2:flags=area', '-c:v', 'libwebp', '-quality', '40', tmp]);
  const b64 = fs.readFileSync(tmp).toString('base64');
  fs.rmSync(tmp);
  return `data:image/webp;base64,${b64}`;
}

/** Silent, web-optimised loop: VP9 WebM + H.264 MP4 (faststart) + WebP poster. Max 30 s. */
function video(input, outBase, maxW) {
  const vf = `scale='min(${maxW},iw)':-2:flags=lanczos,fps=30`;
  ff(['-i', input, '-t', '30', '-an', '-vf', vf, '-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', '41', '-row-mt', '1', '-deadline', 'good', '-cpu-used', '2', `${outBase}.webm`]);
  ff(['-i', input, '-t', '30', '-an', '-vf', vf, '-c:v', 'libx264', '-preset', 'slow', '-crf', '29', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', `${outBase}.mp4`]);
  ff(['-ss', '0.4', '-i', input, '-frames:v', '1', '-vf', `scale='min(${maxW},iw)':-2:flags=lanczos`, '-c:v', 'libwebp', '-quality', '80', `${outBase}-poster.webp`]);
  const rel = (f) => '/' + path.relative('public', f).split(path.sep).join('/');
  return { webm: rel(`${outBase}.webm`), mp4: rel(`${outBase}.mp4`), poster: rel(`${outBase}-poster.webp`), ...probe(`${outBase}.mp4`) };
}

const manifest = fs.existsSync(MANIFEST) ? JSON.parse(fs.readFileSync(MANIFEST, 'utf8')) : {};
if (!fs.existsSync(SRC)) {
  console.log(`No ${SRC}/ folder. Put the originals in ${SRC}/<slug>/ (see header of this script).`);
  process.exit(0);
}
for (const slug of fs.readdirSync(SRC).filter((d) => fs.statSync(path.join(SRC, d)).isDirectory())) {
  if (only && slug !== only) continue;
  const dir = path.join(SRC, slug);
  const out = path.join(OUT, slug);
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(out, { recursive: true });
  const entry = {};
  const cover = find(dir, 'cover', IMG);
  if (!cover) { console.warn(`! ${slug}: missing cover image, skipped`); continue; }
  entry.cover = { ...image(cover, path.join(out, 'cover.webp'), 2000), blur: blur(cover, path.join(out, '.blur.webp')) };
  image(cover, path.join(out, 'cover-960.webp'), 960);
  const mobileCover = find(dir, 'mobile-cover', IMG);
  const desktop = find(dir, 'desktop', VID);
  // The poster of the desktop video is the real cover (sharper than a video frame).
  if (desktop) entry.desktop = { ...video(desktop, path.join(out, 'desktop'), 1600), poster: entry.cover.src };
  const mobile = find(dir, 'mobile', VID);
  if (mobile) {
    entry.mobile = video(mobile, path.join(out, 'mobile'), 720);
    // A real mobile screenshot is sharper than a video frame: use it as the poster when there is one.
    if (mobileCover) {
      fs.rmSync(path.join(out, 'mobile-poster.webp'), { force: true });
      entry.mobile.poster = image(mobileCover, path.join(out, 'mobile.webp'), 720).src;
    }
  }
  else if (mobileCover) { const img = image(mobileCover, path.join(out, 'mobile.webp'), 720); entry.mobile = { poster: img.src, width: img.width, height: img.height }; }
  const gdir = path.join(dir, 'gallery');
  if (fs.existsSync(gdir)) {
    entry.gallery = fs.readdirSync(gdir).filter((f) => IMG.some((e) => f.toLowerCase().endsWith(e))).sort().map((f, i) => {
      const img = image(path.join(gdir, f), path.join(out, `gallery-${i + 1}.webp`), 1600);
      // Alt texts are written by hand in the manifest; keep them when the media is rebuilt.
      return { ...img, alt: manifest[slug]?.gallery?.[i]?.alt ?? { ca: '', es: '' } };
    });
  }
  manifest[slug] = entry;
  console.log(`✓ ${slug}`, Object.keys(entry).join(', '));
}
fs.writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2) + '\n');
console.log(`manifest → ${MANIFEST}`);

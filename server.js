const express = require('express');
const { execFile } = require('child_process');
const fs = require('fs/promises');
const os = require('os');
const path = require('path');

const app = express();
app.use(express.static(path.join(__dirname, 'public.')));

const HOSTS = ['youtube.com', 'youtu.be', 'instagram.com', 'snapchat.com'];

function allowed(link) {
  try {
    const u = new URL(link);
    return u.protocol === 'https:' &&
      HOSTS.some(h => u.hostname === h || u.hostname.endsWith('.' + h));
  } catch { return false; }
}

let active = 0; // simple limit so the server is not overloaded

app.get('/api/download', async (req, res) => {
  const { url, format } = req.query;
  if (!allowed(url) || !['mp3', 'mp4'].includes(format))
    return res.status(400).json({ error: 'Enter a valid YouTube, Instagram or Snapchat link.' });
  if (active >= 3)
    return res.status(429).json({ error: 'Server is busy. Try again in a minute.' });

  active++;
  let dir;
  try {
    dir = await fs.mkdtemp(path.join(os.tmpdir(), 'ms-'));
    const args = ['--no-playlist', '--max-filesize', '300M', '--js-runtimes', 'node',
      '-o', path.join(dir, '%(title).80s.%(ext)s')];
    if (format === 'mp3') args.push('-x', '--audio-format', 'mp3');
    else args.push('-f', 'bv*+ba/b', '-S', 'vcodec:h264,res:1080,acodec:m4a',
      '--merge-output-format', 'mp4', '--remux-video', 'mp4');
    args.push('--', url);

    await new Promise((ok, fail) =>
      execFile('yt-dlp', args, { timeout: 300000, maxBuffer: 10 * 1024 * 1024 },
        (err, out, stderr) => err ? fail(new Error(stderr || err.message)) : ok()));

    const file = (await fs.readdir(dir)).find(f => f.endsWith('.' + format));
    if (!file) throw new Error('No file produced');

    res.download(path.join(dir, file), file, () =>
      fs.rm(dir, { recursive: true, force: true }));
  } catch (e) {
    console.error(e.message);
    if (dir) fs.rm(dir, { recursive: true, force: true });
    res.status(500).json({ error: 'Could not download. The post may be private, too large or unsupported.' });
  } finally {
    active--;
  }
});

app.listen(process.env.PORT || 3000, () => console.log('Open http://localhost:3000'));

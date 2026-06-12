const express = require('express');
const axios = require('axios');
const cors = require('cors');
const helmet = require('helmet');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json());
app.use(express.static('public'));

// ── FETCH VIDEO INFO ──
app.post('/api/download', async (req, res) => {
  const { url } = req.body;
  if (!url) return res.status(400).json({ error: 'No URL provided' });

  try {
    const response = await axios.post(
      'https://www.tikwm.com/api/',
      new URLSearchParams({ url, hd: 1 }),
      { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }
    );

    const data = response.data;
    if (data.code !== 0) return res.status(400).json({ error: 'Could not fetch video. Make sure the link is correct.' });

    const d = data.data;
    res.json({
      title:    d.title,
      author:   d.author?.nickname || 'Unknown',
      cover:    d.cover,
      duration: d.duration,
      hd:       d.hdplay,
      sd:       d.play,
      mp3:      d.music,
      wm:       d.wmplay,
    });

  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: 'Server error. Please try again.' });
  }
});

// ── PROXY DOWNLOAD ──
// Streams the video/audio directly through our server so the browser saves it as a file
app.get('/api/proxy', async (req, res) => {
  const { url, filename } = req.query;
  if (!url) return res.status(400).json({ error: 'No URL' });

  try {
    const response = await axios.get(url, {
      responseType: 'stream',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Referer': 'https://www.tiktok.com/'
      }
    });

    const ext = (filename || 'video').endsWith('.mp3') ? 'mp3' : 'mp4';
    const name = filename || `tiksave.${ext}`;

    res.setHeader('Content-Disposition', `attachment; filename="${name}"`);
    res.setHeader('Content-Type', ext === 'mp3' ? 'audio/mpeg' : 'video/mp4');
    response.data.pipe(res);

  } catch (err) {
    console.error('Proxy error:', err.message);
    res.status(500).json({ error: 'Could not fetch file.' });
  }
});

// ── SERVE FRONTEND ──
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => console.log(`✅ TikSave HD running on port ${PORT}`));

'use strict';
// Builds one audio track that is exactly as long as the video, so voice and picture cannot drift.
const fs = require('fs');
const { spawnSync } = require('child_process');

const RATE = 48000;

function decode(ffmpeg, file) { // any audio format -> interleaved stereo 16-bit samples
  const r = spawnSync(ffmpeg, ['-v', 'error', '-i', file, '-vn', '-f', 's16le', '-ac', '2', '-ar', String(RATE), 'pipe:1'], { maxBuffer: 1024 * 1024 * 512, windowsHide: true });
  if (r.status !== 0 || !r.stdout || r.stdout.length < 4) throw new Error(`Cannot read audio file ${file}: ${String(r.stderr || '').trim()}`);
  const bytes = r.stdout.length - (r.stdout.length % 4);
  return new Int16Array(new Uint8Array(r.stdout.subarray(0, bytes)).buffer);
}

const seconds = (pcm) => pcm.length / 2 / RATE;

// clips: [{ pcm, at }] with "at" in seconds. music is optional and loops under the voice.
function buildTrack({ duration, clips, music }) {
  const frames = Math.round(duration * RATE);
  const mix = new Float32Array(frames * 2);
  const speech = new Uint8Array(Math.ceil(frames / 480) + 1); // 10 ms blocks that contain voice
  for (const { pcm, at } of clips) {
    const offset = Math.round(at * RATE);
    const len = Math.min(pcm.length / 2, frames - offset);
    for (let i = 0; i < len; i++) { mix[(offset + i) * 2] += pcm[i * 2]; mix[(offset + i) * 2 + 1] += pcm[i * 2 + 1]; }
    for (let b = Math.floor(offset / 480); b <= Math.floor((offset + len) / 480) && b < speech.length; b++) speech[b] = 1;
  }
  if (music) {
    let gain = 0.18;
    for (let i = 0; i < frames; i++) {
      const target = speech[Math.floor(i / 480)] ? 0.07 : 0.18; // duck the music under the voice
      gain += (target - gain) * 0.0002;
      const fade = Math.min(1, i / RATE, (frames - i) / (RATE * 1.5));
      const j = (i * 2) % music.length;
      mix[i * 2] += music[j] * gain * fade; mix[i * 2 + 1] += music[j + 1] * gain * fade;
    }
  }
  const out = new Int16Array(mix.length);
  for (let i = 0; i < mix.length; i++) out[i] = Math.max(-32768, Math.min(32767, Math.round(mix[i])));
  return out;
}

function writeWav(file, pcm) {
  const data = Buffer.from(pcm.buffer, pcm.byteOffset, pcm.byteLength);
  const h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + data.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(2, 22);
  h.writeUInt32LE(RATE, 24); h.writeUInt32LE(RATE * 4, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(data.length, 40);
  fs.writeFileSync(file, Buffer.concat([h, data]));
}

module.exports = { RATE, decode, seconds, buildTrack, writeWav };

import test from 'node:test';
import assert from 'node:assert/strict';
import { typeVideo } from './outils.mjs';

test('formats vidéo acceptés', () => {
  assert.deepEqual(typeVideo('IMG_9838.MOV'), ['video/quicktime', 'mov']);
  assert.deepEqual(typeVideo('clip.m4v'), ['video/mp4', 'mp4']);
  for (const v of ['photo.jpg', 'mp4', '', null]) assert.equal(typeVideo(v), null);
});

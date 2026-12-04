import { existsSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import manifest from './manifest';

const ROOT = join(__dirname, '..');

/** 매니페스트 src(`/icons/…`, `/apple-icon.png`) → 저장소 안 실제 파일 */
function toRepoFile(src: string): string {
  return src.startsWith('/icons/')
    ? join(ROOT, 'public', src)
    : join(ROOT, 'app', src);
}

describe('app/manifest', () => {
  it('any 192·512, maskable 192·512, apple-icon 180 을 싣는다', () => {
    // Arrange · Act
    const icons = manifest().icons ?? [];

    // Assert
    expect(icons).toEqual([
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
      {
        src: '/icons/icon-192-maskable.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'maskable',
      },
      {
        src: '/icons/icon-512-maskable.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
      { src: '/apple-icon.png', sizes: '180x180', type: 'image/png' },
    ]);
  });

  it('매니페스트가 가리키는 아이콘 파일과 알림 배지 파일이 저장소에 있다', () => {
    // Arrange
    const files = [
      ...(manifest().icons ?? []).map((icon) => toRepoFile(icon.src)),
      join(ROOT, 'public/icons/badge-96.png'),
    ];

    // Act
    const missing = files.filter((file) => !existsSync(file));

    // Assert
    expect(missing).toEqual([]);
  });
});

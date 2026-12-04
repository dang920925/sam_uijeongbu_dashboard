// @vitest-environment node
// 목 공연 "단원 모집 중" 스위치(recruiting-switch develop §2 FN-RS2) — 서버 DTO·서비스 동작과 검증 순서(PT-006)를 따르는지 확인한다.
import { handleMockRequest } from '@/src/_mock/backend/mock-router';
import { getStore, resetStoreData } from '@/src/_mock/backend/mock-store';
import type {
  AdminPerformanceListItemResponse,
  AdminPerformanceResponse,
} from '@/src/types/performance';

const TOKEN = 'spec-token';
const INVALID_MESSAGE = 'memberRecruiting 은 true 또는 false 여야 합니다.';
const MISSING_ID = '0190f000-0000-7000-8000-00000000ffff';

type ErrorBody = { code?: string; message?: string };

async function call<T = Record<string, unknown>>(
  method: string,
  path: string,
  body?: unknown
): Promise<{ status: number; body: T & ErrorBody }> {
  const res = await handleMockRequest({
    method,
    path,
    search: '',
    token: TOKEN,
    contentType: body === undefined ? null : 'application/json',
    body:
      body === undefined
        ? null
        : (new TextEncoder().encode(JSON.stringify(body))
            .buffer as ArrayBuffer),
    visitorIp: null,
    bffPath: path,
  });
  const text = await res.text();
  return {
    status: res.status,
    body: (text ? JSON.parse(text) : {}) as T & ErrorBody,
  };
}

const BASE_BODY = {
  title: 'fixture-mrs-공연',
  type: 'PLAY',
  status: 'ONGOING',
  description: null,
  posterImageUrl: null,
  detailImageUrls: [],
  isVisible: true,
};

const detailPath = (id: string) => `/v1/admin/performances/${id}`;

async function create(extra: Record<string, unknown> = {}) {
  return call<AdminPerformanceResponse>('POST', '/v1/admin/performances', {
    ...BASE_BODY,
    ...extra,
  });
}

describe('목 공연 단원 모집 중 스위치', () => {
  beforeEach(() => {
    resetStoreData();
    const store = getStore();
    store.sessions.set(TOKEN, Date.now() + 60_000);
    store.sessionVersions.set(TOKEN, 0);
  });

  it('POST 에서 memberRecruiting 을 생략하면 false 로 만들고 목록·상세에 담는다', async () => {
    // Act
    const created = await create();
    const list = await call<{ items: AdminPerformanceListItemResponse[] }>(
      'GET',
      '/v1/admin/performances'
    );
    const detail = await call<AdminPerformanceResponse>(
      'GET',
      detailPath(created.body.id)
    );
    // Assert
    expect(created.status).toBe(201);
    expect(created.body.memberRecruiting).toBe(false);
    expect(
      list.body.items.find((p) => p.id === created.body.id)?.memberRecruiting
    ).toBe(false);
    expect(detail.body.memberRecruiting).toBe(false);
  });

  it('POST·PATCH 의 true/false 를 저장하고 PATCH 에서 생략하면 그대로 둔다', async () => {
    // Arrange
    const created = await create({ memberRecruiting: true });
    // Act
    const untouched = await call<AdminPerformanceResponse>(
      'PATCH',
      detailPath(created.body.id),
      { title: 'fixture-mrs-이름만' }
    );
    const off = await call<AdminPerformanceResponse>(
      'PATCH',
      detailPath(created.body.id),
      { memberRecruiting: false }
    );
    // Assert
    expect(created.body.memberRecruiting).toBe(true);
    expect(untouched.body.memberRecruiting).toBe(true);
    expect(off.status).toBe(200);
    expect(off.body.memberRecruiting).toBe(false);
  });

  it.each([null, 'true', 1])(
    'POST 의 memberRecruiting=%j 는 400 COMMON_001 서버 문구이고 공연이 늘지 않는다',
    async (value) => {
      // Arrange
      const before = getStore().performances.length;
      // Act
      const res = await create({ memberRecruiting: value });
      // Assert
      expect(res.status).toBe(400);
      expect(res.body.code).toBe('COMMON_001');
      expect(res.body.message).toBe(INVALID_MESSAGE);
      expect(getStore().performances.length).toBe(before);
    }
  );

  it.each([null, 'true', 0])(
    'PATCH 의 memberRecruiting=%j 는 400 COMMON_001 서버 문구이고 값이 바뀌지 않는다',
    async (value) => {
      // Arrange
      const created = await create({ memberRecruiting: true });
      // Act
      const res = await call('PATCH', detailPath(created.body.id), {
        title: 'fixture-mrs-바뀌면 안 됨',
        memberRecruiting: value,
      });
      const detail = await call<AdminPerformanceResponse>(
        'GET',
        detailPath(created.body.id)
      );
      // Assert
      expect(res.status).toBe(400);
      expect(res.body.code).toBe('COMMON_001');
      expect(res.body.message).toBe(INVALID_MESSAGE);
      expect(detail.body.memberRecruiting).toBe(true);
      expect(detail.body.title).toBe('fixture-mrs-공연');
    }
  );

  it('없는 공연에 잘못된 memberRecruiting 을 PATCH 하면 404 보다 400 이 먼저다(서버 순서)', async () => {
    // Act
    const res = await call('PATCH', detailPath(MISSING_ID), {
      memberRecruiting: 'true',
    });
    // Assert
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('COMMON_001');
    expect(res.body.message).toBe(INVALID_MESSAGE);
  });

  it('없는 공연에 올바른 memberRecruiting 을 PATCH 하면 404 PERF_001 이다', async () => {
    // Act
    const res = await call('PATCH', detailPath(MISSING_ID), {
      memberRecruiting: true,
    });
    // Assert
    expect(res.status).toBe(404);
    expect(res.body.code).toBe('PERF_001');
  });
});

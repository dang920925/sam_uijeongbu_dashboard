// @vitest-environment node
// 목 팀 자료실 계약(team-materials develop §2 FN-TM1) — 화면·E2E(T-9·T-10)가 기대는 목 동작을 확인한다.
import { handleMockRequest } from '@/src/_mock/backend/mock-router';
import { getStore, resetStoreData } from '@/src/_mock/backend/mock-store';
import type { AdminMaterialResponse } from '@/src/types/performance-materials';

const TOKEN = 'spec-token';
const URL_OK = 'https://drive.google.com/drive/folders/fixture-tm';

async function call<T = Record<string, unknown>>(
  method: string,
  path: string,
  body?: unknown,
  token: string | null = TOKEN
): Promise<{ status: number; body: T }> {
  const res = await handleMockRequest({
    method,
    path,
    search: '',
    token,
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
  return { status: res.status, body: (text ? JSON.parse(text) : {}) as T };
}

async function createPerformance(): Promise<string> {
  const perf = await call<{ id: string }>('POST', '/v1/admin/performances', {
    title: 'fixture-spec-자료 공연',
    type: 'PLAY',
    status: 'UPCOMING',
    description: null,
    posterUrl: null,
    detailImageUrls: [],
    isVisible: true,
  });
  return perf.body.id;
}

const listPath = (id: string) => `/v1/admin/performances/${id}/materials`;

async function add(performanceId: string, kind: string, title: string) {
  return call<AdminMaterialResponse & { code?: string; message?: string }>(
    'POST',
    listPath(performanceId),
    { kind, title, url: URL_OK }
  );
}

async function list(performanceId: string) {
  const res = await call<{ items: AdminMaterialResponse[] }>(
    'GET',
    listPath(performanceId)
  );
  return res.body.items;
}

describe('목 팀 자료실', () => {
  beforeEach(() => {
    resetStoreData();
    const store = getStore();
    store.sessions.set(TOKEN, Date.now() + 60_000);
    store.sessionVersions.set(TOKEN, 0);
  });

  it('추가는 앞뒤 공백을 지워 맨 뒤에 붙고 목록은 sort_order 순이다', async () => {
    // Arrange
    const performanceId = await createPerformance();
    // Act
    await add(performanceId, 'MR', 'fixture-MR');
    const created = await call<AdminMaterialResponse>(
      'POST',
      listPath(performanceId),
      { kind: 'SCRIPT', title: '  fixture-대본  ', url: ` ${URL_OK} ` }
    );
    // Assert
    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({
      kind: 'SCRIPT',
      title: 'fixture-대본',
      url: URL_OK,
      sortOrder: 1,
    });
    expect((await list(performanceId)).map((m) => m.title)).toEqual([
      'fixture-MR',
      'fixture-대본',
    ]);
  });

  it.each([
    ['url', 'javascript:alert(1)'],
    ['url', 'http://drive.google.com/x'],
    ['url', 'data:text/html,x'],
    ['url', ''],
    ['url', `https://drive.google.com/${'a'.repeat(1976)}`],
    ['title', ''],
    ['title', '가'.repeat(101)],
  ])(
    '잘못된 %s(%#번째) 는 400 COMMON_001 이고 저장되지 않는다',
    async (field, value) => {
      // Arrange
      const performanceId = await createPerformance();
      const body = {
        kind: 'SCRIPT',
        title: 'fixture-대본',
        url: URL_OK,
        [field]: value,
      };
      // Act
      const res = await call<{ code: string; message: string }>(
        'POST',
        listPath(performanceId),
        body
      );
      // Assert
      expect(res.status).toBe(400);
      expect(res.body.code).toBe('COMMON_001');
      expect(await list(performanceId)).toHaveLength(0);
    }
  );

  it('주소 오류는 서버 문구 그대로, 2001자 주소는 길이 문구다', async () => {
    // Arrange
    const performanceId = await createPerformance();
    const long = `https://drive.google.com/${'a'.repeat(2001 - 25)}`;
    // Act
    const bad = await call<{ message: string }>(
      'POST',
      listPath(performanceId),
      {
        kind: 'SCRIPT',
        title: 'fixture',
        url: 'http://x.com',
      }
    );
    const tooLong = await call<{ message: string }>(
      'POST',
      listPath(performanceId),
      { kind: 'SCRIPT', title: 'fixture', url: long }
    );
    // Assert
    expect(long).toHaveLength(2001);
    expect(bad.body.message).toBe('https:// 로 시작하는 주소를 입력해주세요.');
    expect(tooLong.body.message).toBe('주소는 2000자 이하로 입력해주세요.');
  });

  it('100개가 차면 409 MAT_003 이다', async () => {
    // Arrange
    const performanceId = await createPerformance();
    for (let i = 0; i < 100; i += 1)
      await add(performanceId, 'OTHER', `f-${i}`);
    // Act
    const res = await add(performanceId, 'OTHER', 'fixture-넘침');
    // Assert
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('MAT_003');
  });

  it('수정은 보낸 필드만 바꾸고 종류가 바뀌어도 sort_order 는 그대로다', async () => {
    // Arrange
    const performanceId = await createPerformance();
    const a = (await add(performanceId, 'SCRIPT', 'fixture-a')).body;
    // Act
    const res = await call<AdminMaterialResponse>(
      'PATCH',
      `/v1/admin/materials/${a.id}`,
      { kind: 'AR' }
    );
    const nullTitle = await call('PATCH', `/v1/admin/materials/${a.id}`, {
      title: null,
    });
    // Assert
    expect(res.body).toMatchObject({
      kind: 'AR',
      title: 'fixture-a',
      sortOrder: a.sortOrder,
    });
    expect(nullTitle.status).toBe(400);
  });

  it('삭제는 204 뒤 목록에서 빠지고 다시 지우거나 고치면 404 MAT_001 이다', async () => {
    // Arrange
    const performanceId = await createPerformance();
    const a = (await add(performanceId, 'SCRIPT', 'fixture-a')).body;
    // Act
    const first = await call('DELETE', `/v1/admin/materials/${a.id}`);
    const again = await call<{ code: string }>(
      'DELETE',
      `/v1/admin/materials/${a.id}`
    );
    const patch = await call<{ code: string }>(
      'PATCH',
      `/v1/admin/materials/${a.id}`,
      { title: 'x' }
    );
    // Assert
    expect(first.status).toBe(204);
    expect(await list(performanceId)).toHaveLength(0);
    expect([again.status, again.body.code]).toEqual([404, 'MAT_001']);
    expect([patch.status, patch.body.code]).toEqual([404, 'MAT_001']);
  });

  it('순서 변경은 배열 순서대로 다시 매기고, 목록이 다르면 400 MAT_002 이다', async () => {
    // Arrange
    const performanceId = await createPerformance();
    const a = (await add(performanceId, 'SCRIPT', 'fixture-a')).body;
    const b = (await add(performanceId, 'SCRIPT', 'fixture-b')).body;
    const orderPath = `${listPath(performanceId)}/order`;
    // Act
    const ok = await call<{ items: AdminMaterialResponse[] }>(
      'PUT',
      orderPath,
      {
        materialIds: [b.id, a.id],
      }
    );
    const missing = await call<{ code: string }>('PUT', orderPath, {
      materialIds: [b.id],
    });
    const duplicated = await call<{ code: string }>('PUT', orderPath, {
      materialIds: [b.id, b.id],
    });
    const notArray = await call<{ code: string }>('PUT', orderPath, {
      materialIds: 'x',
    });
    // Assert
    expect(ok.body.items.map((m) => [m.id, m.sortOrder])).toEqual([
      [b.id, 0],
      [a.id, 1],
    ]);
    expect([missing.status, missing.body.code]).toEqual([400, 'MAT_002']);
    expect(duplicated.body.code).toBe('MAT_002');
    expect([notArray.status, notArray.body.code]).toEqual([400, 'COMMON_001']);
  });

  it('없는 공연은 404 PERF_001, 세션이 없으면 401 AUTH_003 이다', async () => {
    // Arrange
    const missingId = '0190f0a1-2b3c-7000-8000-0000000000ff';
    // Act
    const res = await call<{ code: string }>('GET', listPath(missingId));
    const anon = await call<{ code: string }>(
      'GET',
      listPath(missingId),
      undefined,
      null
    );
    // Assert
    expect([res.status, res.body.code]).toEqual([404, 'PERF_001']);
    expect([anon.status, anon.body.code]).toEqual([401, 'AUTH_003']);
  });
});

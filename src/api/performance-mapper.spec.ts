import { describe, expect, it } from 'vitest';

import {
  fromClassItemResponse,
  fromPerformanceListItemResponse,
  fromPerformanceResponse,
  toClassFormInput,
  toClassUpsertRequest,
  toPerformanceFormInput,
  toPerformanceUpsertRequest,
} from '@/src/api/performance-mapper';
import type { AdminPerformanceResponse } from '@/src/types/performance';

const RESPONSE: AdminPerformanceResponse = {
  id: 'p1',
  title: 'fixture-공연',
  type: 'PLAY',
  status: 'UPCOMING',
  isVisible: true,
  posterImageUrl: null,
  createdAt: '2026-11-19T01:00:00.000Z',
  seatSelectionEnabled: false,
  memberRecruiting: false,
  description: null,
  detailImageUrls: [],
  updatedAt: '2026-11-19T01:00:00.000Z',
};

describe('performance-mapper', () => {
  it('상세 응답을 화면 모델로 매핑하고 상세 이미지는 항상 배열로 둔다', () => {
    // Arrange
    const res = {
      ...RESPONSE,
      detailImageUrls: undefined as unknown as string[],
    };
    // Act
    const model = fromPerformanceResponse(res);
    // Assert
    expect(model.detailImageUrls).toEqual([]);
    expect(model.title).toBe('fixture-공연');
  });

  it('폼 입력의 빈 설명은 null, 제목은 앞뒤 공백을 지워 요청 바디로 만든다', () => {
    // Arrange
    const input = {
      ...toPerformanceFormInput(fromPerformanceResponse(RESPONSE)),
      title: '  제목 ',
      description: '   ',
    };
    // Act
    const request = toPerformanceUpsertRequest(input);
    // Assert
    expect(request).toEqual({
      title: '제목',
      type: 'PLAY',
      status: 'UPCOMING',
      description: null,
      posterImageUrl: null,
      detailImageUrls: [],
      isVisible: true,
      memberRecruiting: false,
    });
  });

  it('memberRecruiting 이 없는 옛 응답은 목록·상세 모두 false 로 읽는다', () => {
    // Arrange
    const { memberRecruiting: _omitted, ...old } = RESPONSE;
    const legacy = old as AdminPerformanceResponse;
    // Act
    const summary = fromPerformanceListItemResponse(legacy);
    const detail = fromPerformanceResponse(legacy);
    // Assert
    expect(summary.memberRecruiting).toBe(false);
    expect(detail.memberRecruiting).toBe(false);
  });

  it('memberRecruiting true 는 화면 모델·수정 폼 초기값·요청 바디까지 그대로 이어진다', () => {
    // Arrange
    const res = { ...RESPONSE, memberRecruiting: true };
    // Act
    const model = fromPerformanceResponse(res);
    const form = toPerformanceFormInput(model);
    const request = toPerformanceUpsertRequest(form);
    // Assert
    expect(fromPerformanceListItemResponse(res).memberRecruiting).toBe(true);
    expect(model.memberRecruiting).toBe(true);
    expect(form.memberRecruiting).toBe(true);
    expect(request.memberRecruiting).toBe(true);
  });

  it('폼에서 끈 memberRecruiting 은 요청 바디에 false 로 담긴다', () => {
    // Arrange
    const form = {
      ...toPerformanceFormInput(
        fromPerformanceResponse({ ...RESPONSE, memberRecruiting: true })
      ),
      memberRecruiting: false,
    };
    // Act
    const request = toPerformanceUpsertRequest(form);
    // Assert
    expect(request.memberRecruiting).toBe(false);
  });

  it('반 폼의 빈 시간·마감일·장소를 null 로 보낸다', () => {
    // Act
    const request = toClassUpsertRequest({
      name: ' A반 ',
      daysOfWeek: ['MON', 'WED'],
      startTime: '19:00',
      endTime: '',
      deadline: '',
      location: '',
      status: 'ACTIVE',
    });
    // Assert
    expect(request).toEqual({
      name: 'A반',
      daysOfWeek: ['MON', 'WED'],
      startTime: '19:00',
      endTime: null,
      deadline: null,
      location: null,
      status: 'ACTIVE',
    });
  });

  it('반 응답을 수정 폼 초기값으로 되돌릴 때 null 은 빈 문자열이 된다', () => {
    // Arrange
    const item = fromClassItemResponse({
      id: 'c1',
      performanceId: 'p1',
      name: 'A반',
      daysOfWeek: ['FRI'],
      startTime: null,
      endTime: null,
      deadline: null,
      location: null,
      status: 'INACTIVE',
      createdAt: '2026-11-19T01:00:00.000Z',
    });
    // Act
    const form = toClassFormInput(item);
    // Assert
    expect(form).toMatchObject({
      startTime: '',
      endTime: '',
      deadline: '',
      location: '',
      status: 'INACTIVE',
    });
  });
});

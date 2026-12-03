import { describe, expect, it } from 'vitest';

import { ApiError } from '@/src/lib/api-client';
import {
  firstMaterialErrorField,
  hasMaterialFormErrors,
  isAcceptableHttpsUrl,
  toMaterialSaveFailure,
  toVisibleMaterialErrors,
  UNTOUCHED_MATERIAL_FORM,
  validateMaterialForm,
} from '@/src/sections/performance-materials/utils/material-form';
import { MSG_TM2 } from '@/src/shared/messages/d-tm2';
import type { MaterialFormInput } from '@/src/types/performance-materials';

function apiError(status: number, code: string, message: string): ApiError {
  return new ApiError(status, {
    statusCode: status,
    status: 'error',
    message,
    code,
    timestamp: '2026-12-03T00:00:00.000Z',
    path: '/api/v1/admin/materials',
  });
}

const VALID: MaterialFormInput = {
  kind: 'MR',
  title: 'Requiem MR-A',
  url: 'https://drive.google.com/file/d/abc/view',
};

describe('validateMaterialForm', () => {
  it('종류·이름·https 주소가 맞으면 오류가 없다', () => {
    // Act
    const errors = validateMaterialForm(VALID);
    // Assert
    expect(errors).toEqual({ kind: null, title: null, url: null });
    expect(hasMaterialFormErrors(errors)).toBe(false);
  });

  it('종류를 고르지 않으면 종류 오류다', () => {
    // Act & Assert
    expect(validateMaterialForm({ ...VALID, kind: null }).kind).toBe(
      MSG_TM2.KIND_REQUIRED
    );
  });

  it.each([
    ['빈 값', ''],
    ['공백만', '   '],
  ])('이름이 %s 이면 입력 요청 오류다(AC-3 이름 0자)', (_label, title) => {
    // Act & Assert
    expect(validateMaterialForm({ ...VALID, title }).title).toBe(
      MSG_TM2.TITLE_REQUIRED
    );
  });

  it('이름 100자는 통과하고 101자는 길이 오류다(AC-3)', () => {
    // Act & Assert
    expect(
      validateMaterialForm({ ...VALID, title: '가'.repeat(100) }).title
    ).toBeNull();
    expect(
      validateMaterialForm({ ...VALID, title: '가'.repeat(101) }).title
    ).toBe(MSG_TM2.TITLE_TOO_LONG);
  });

  it('이름은 앞뒤 공백을 빼고 센다', () => {
    // Act & Assert
    expect(
      validateMaterialForm({ ...VALID, title: `  ${'가'.repeat(100)}  ` }).title
    ).toBeNull();
  });

  it.each([
    ['javascript:', 'javascript:alert(1)'],
    ['http:', 'http://drive.google.com/file/d/abc/view'],
    ['data:', 'data:text/html,<script>alert(1)</script>'],
    ['빈 값', ''],
    ['공백만', '   '],
    ['호스트에 점 없음', 'https://localhost/a'],
    ['중간 공백', 'https://drive.google.com/a b'],
    ['https 만', 'https://'],
    ['대문자 HTTPS', 'HTTPS://drive.google.com/file/d/abc/view'],
  ])('주소가 %s 이면 https 오류다(AC-3)', (_label, url) => {
    // Act & Assert
    expect(validateMaterialForm({ ...VALID, url }).url).toBe(MSG_TM2.URL_HTTPS);
  });

  it('주소 2000자는 통과하고 2001자는 길이 오류다(AC-3)', () => {
    // Arrange
    const base = 'https://drive.google.com/';
    const url2000 = base + 'a'.repeat(2000 - base.length);
    // Act & Assert
    expect(url2000).toHaveLength(2000);
    expect(validateMaterialForm({ ...VALID, url: url2000 }).url).toBeNull();
    expect(validateMaterialForm({ ...VALID, url: `${url2000}a` }).url).toBe(
      MSG_TM2.URL_TOO_LONG
    );
  });

  it('주소는 앞뒤 공백을 빼고 검사한다', () => {
    // Act & Assert
    expect(
      validateMaterialForm({ ...VALID, url: `  ${VALID.url}  ` }).url
    ).toBeNull();
  });
});

describe('isAcceptableHttpsUrl', () => {
  it('forms.gle 등 다른 호스트의 https 주소도 받는다(호스트 제한 없음 J-TM2)', () => {
    // Act & Assert
    expect(isAcceptableHttpsUrl('https://forms.gle/abc')).toBe(true);
    // 대문자 HTTPS:// 는 서버·DB CHECK 가 거부하므로 화면도 막는다(리뷰 제안 1)
    expect(isAcceptableHttpsUrl('HTTPS://drive.google.com/x')).toBe(false);
  });
});

describe('toVisibleMaterialErrors', () => {
  const errors = validateMaterialForm({ kind: null, title: '', url: '' });

  it('제출 전에는 떠난(blur) 필드의 오류만 보인다', () => {
    // Act
    const visible = toVisibleMaterialErrors(
      errors,
      { ...UNTOUCHED_MATERIAL_FORM, url: true },
      false
    );
    // Assert
    expect(visible).toEqual({
      kind: null,
      title: null,
      url: MSG_TM2.URL_HTTPS,
    });
  });

  it('제출하면 모든 오류가 보이고 첫 오류 필드는 화면 순서(종류)다', () => {
    // Act
    const visible = toVisibleMaterialErrors(
      errors,
      UNTOUCHED_MATERIAL_FORM,
      true
    );
    // Assert
    expect(visible).toEqual({
      kind: MSG_TM2.KIND_REQUIRED,
      title: MSG_TM2.TITLE_REQUIRED,
      url: MSG_TM2.URL_HTTPS,
    });
    expect(firstMaterialErrorField(visible)).toBe('kind');
  });

  it('오류가 없으면 첫 오류 필드는 null 이다', () => {
    // Act & Assert
    expect(firstMaterialErrorField(validateMaterialForm(VALID))).toBeNull();
  });
});

describe('toMaterialSaveFailure', () => {
  it('400 COMMON_001·409 MAT_003 은 서버 문구를 폼 안에 보인다', () => {
    // Arrange
    const invalid = apiError(
      400,
      'COMMON_001',
      'https:// 로 시작하는 주소를 입력해주세요.'
    );
    const full = apiError(
      409,
      'MAT_003',
      '자료는 작품당 100개까지 등록할 수 있습니다.'
    );
    // Act & Assert
    expect(toMaterialSaveFailure(invalid)).toEqual({
      type: 'dialog',
      message: 'https:// 로 시작하는 주소를 입력해주세요.',
    });
    expect(toMaterialSaveFailure(full)).toEqual({
      type: 'dialog',
      message: '자료는 작품당 100개까지 등록할 수 있습니다.',
    });
  });

  it('404 MAT_001 은 폼을 닫고 스낵바로 알린다', () => {
    // Arrange
    const gone = apiError(404, 'MAT_001', '자료를 찾을 수 없습니다.');
    // Act & Assert
    expect(toMaterialSaveFailure(gone)).toEqual({
      type: 'gone',
      message: '자료를 찾을 수 없습니다.',
    });
  });

  it('5xx·본문 없는 실패·네트워크 오류는 다시 시도 안내다', () => {
    // Arrange
    const server = apiError(500, 'COMMON_003', '서버 오류');
    // Act & Assert
    expect(toMaterialSaveFailure(server)).toEqual({
      type: 'dialog',
      message: MSG_TM2.SAVE_FAILED,
    });
    expect(toMaterialSaveFailure(new ApiError(503, null))).toEqual({
      type: 'dialog',
      message: MSG_TM2.SAVE_FAILED,
    });
    expect(toMaterialSaveFailure(new TypeError('Failed to fetch'))).toEqual({
      type: 'dialog',
      message: MSG_TM2.SAVE_FAILED,
    });
  });

  it('401 은 전역 세션 만료 흐름에 맡긴다', () => {
    // Act & Assert
    expect(
      toMaterialSaveFailure(apiError(401, 'AUTH_003', '로그인이 필요합니다.'))
    ).toEqual({ type: 'unauthorized' });
  });
});

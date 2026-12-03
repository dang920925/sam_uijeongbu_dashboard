import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { MaterialFormDialog } from '@/src/sections/performance-materials/components/material-form-dialog';
import { useMaterialDialog } from '@/src/sections/performance-materials/view/use-material-dialog';
import { MSG_TM2 } from '@/src/shared/messages/d-tm2';

// AC-3 대시보드 폼 단위 — 잘못된 값은 제출 전(제출·blur)에 오류 문구가 보이고 요청을 보내지 않는다.

function Harness() {
  const dialog = useMaterialDialog({
    performanceId: 'p-1',
    items: [],
    snackbar: { success: vi.fn(), error: vi.fn() },
    onReorder: vi.fn(),
  });
  return (
    <>
      <button type='button' onClick={dialog.onOpenCreate}>
        열기
      </button>
      <MaterialFormDialog dialog={dialog.state} />
    </>
  );
}

function openDialog() {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <Harness />
    </QueryClientProvider>
  );
  fireEvent.click(screen.getByRole('button', { name: '열기' }));
  return screen.getByRole('dialog', { name: MSG_TM2.DIALOG_ADD });
}

function fill(dialog: HTMLElement, label: string, value: string) {
  const input = within(dialog).getByLabelText(label, { exact: false });
  fireEvent.change(input, { target: { value } });
  fireEvent.blur(input);
  return input;
}

describe('MaterialFormDialog', () => {
  let fetchSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    fetchSpy = vi.spyOn(globalThis, 'fetch');
  });

  afterEach(() => {
    cleanup();
    fetchSpy.mockRestore();
  });

  it('빈 폼을 저장하면 세 필드 오류를 보이고 요청하지 않는다', () => {
    // Arrange
    const dialog = openDialog();
    // Act
    fireEvent.click(within(dialog).getByRole('button', { name: '저장' }));
    // Assert
    expect(within(dialog).getByText(MSG_TM2.KIND_REQUIRED)).toBeTruthy();
    expect(within(dialog).getByText(MSG_TM2.TITLE_REQUIRED)).toBeTruthy();
    expect(within(dialog).getByText(MSG_TM2.URL_HTTPS)).toBeTruthy();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('제출 전에는 떠난 필드의 오류만 보인다', () => {
    // Arrange
    const dialog = openDialog();
    // Act
    fill(dialog, MSG_TM2.FIELD_URL, 'http://drive.google.com/file/d/x/view');
    // Assert
    expect(within(dialog).getByText(MSG_TM2.URL_HTTPS)).toBeTruthy();
    expect(within(dialog).queryByText(MSG_TM2.TITLE_REQUIRED)).toBeNull();
    expect(within(dialog).queryByText(MSG_TM2.KIND_REQUIRED)).toBeNull();
  });

  it.each([
    ['javascript:alert(1)', MSG_TM2.URL_HTTPS],
    ['http://drive.google.com/file/d/x/view', MSG_TM2.URL_HTTPS],
    ['data:text/html,hi', MSG_TM2.URL_HTTPS],
    ['', MSG_TM2.URL_HTTPS],
    [`https://drive.google.com/${'a'.repeat(1976)}`, MSG_TM2.URL_TOO_LONG],
  ])(
    '주소 %s 를 넣고 떠나면 오류 문구와 aria-invalid 가 붙는다',
    (url, message) => {
      // Arrange
      const dialog = openDialog();
      // Act
      const input = fill(dialog, MSG_TM2.FIELD_URL, url);
      // Assert
      const error = within(dialog).getByText(message);
      expect(input.getAttribute('aria-invalid')).toBe('true');
      expect(input.getAttribute('aria-describedby')).toBe(error.id);
    }
  );

  it('이름 0자·101자는 오류이고 글자 수를 n/100 으로 보인다', () => {
    // Arrange
    const dialog = openDialog();
    // Act
    fill(dialog, MSG_TM2.FIELD_TITLE, '');
    const empty = within(dialog).getByText(MSG_TM2.TITLE_REQUIRED);
    fill(dialog, MSG_TM2.FIELD_TITLE, '가'.repeat(101));
    // Assert
    expect(empty).toBeTruthy();
    expect(within(dialog).getByText(MSG_TM2.TITLE_TOO_LONG)).toBeTruthy();
    expect(within(dialog).getByText('101/100')).toBeTruthy();
  });

  it('올바른 주소면 오류 대신 도움말을 보인다', () => {
    // Arrange
    const dialog = openDialog();
    // Act
    const input = fill(
      dialog,
      MSG_TM2.FIELD_URL,
      'https://drive.google.com/file/d/x/view'
    );
    // Assert
    expect(within(dialog).queryByText(MSG_TM2.URL_HTTPS)).toBeNull();
    expect(within(dialog).getByText(MSG_TM2.FIELD_URL_HELP)).toBeTruthy();
    expect(input.getAttribute('aria-invalid')).toBe('false');
  });
});

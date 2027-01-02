import type { ReactElement } from 'react';

import { QueryWrapper } from './query-wrapper';
import { rtlRender, userEvent } from './test-utils';

/** Monte une page avec un cache neuf, et rend de quoi s'en servir. */
export function rendrePage(page: ReactElement) {
  rtlRender(page, { wrapper: QueryWrapper });
  return userEvent.setup({ pointerEventsCheck: 0 });
}

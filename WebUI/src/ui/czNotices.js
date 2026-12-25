/**
 * ABDCZ101 -- ui/czNotices.js
 * Shared accessible NoticeService (aria-live, dedupe, bounded queue) wrapper.
 */

import { createNoticeService } from '@abdsynths/shared/components';
import { t } from '../i18n/index.js';

export function createCzNotices({ host = null, translate = t, autoHideMs = 4000, maxVisible = 3 } = {}) {
  const service = createNoticeService({ host, t: translate, autoHideMs, maxVisible });

  return {
    service,
    push: (message, severity = 'info') => service.push({ severity, message }),
    info: (message) => service.push({ severity: 'info', message }),
    success: (message) => service.push({ severity: 'success', message }),
    warn: (message) => service.push({ severity: 'warning', message }),
    error: (message) => service.push({ severity: 'error', message: String(message ?? '') }),
    dismiss: (id) => service.dismiss(id),
    list: () => service.list(),
    getLog: () => service.getLog(),
    destroy: () => service.destroy(),
  };
}

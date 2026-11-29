import type { TimeBucket } from '@mira/contract';
import { t } from '../../i18n';

/** Tên nhóm giờ theo ngôn ngữ đang dùng. Thay cho `BUCKET_LABEL_VI` ở các màn Thời gian. */
export function bucketLabel(b: TimeBucket): string {
  switch (b) {
    case 'work':
      return t('common.bucketWork');
    case 'family':
      return t('common.bucketFamily');
    case 'personal':
      return t('common.bucketPersonal');
    case 'waste':
      return t('common.bucketWaste');
  }
}

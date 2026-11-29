/** Test chạy bằng tiếng Việt, đơn vị VND: số trong test viết theo bản gốc. */
import { setLangForTest } from './i18n';
import { setDetectedCurrencyForTest } from './lib/currency';

setLangForTest('vi');
setDetectedCurrencyForTest('VND');

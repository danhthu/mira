/** Gom các từ điển. Thêm một phần mới thì thêm một dòng ở đây. */
import * as common from './common';
import * as app from './app';
import * as auth from './auth';
import * as chat from './chat';
import * as goal from './goal';
import * as home from './home';
import * as kpi from './kpi';
import * as me from './me';
import * as money from './money';
import * as time from './time';
import * as review from './review';
import * as ui from './ui';
import * as lib from './lib';

export const DICTS: Record<string, { vi: Record<string, string>; en: Record<string, string>; id: Record<string, string> }> = {
  common,
  app,
  auth,
  chat,
  goal,
  home,
  kpi,
  me,
  money,
  time,
  review,
  ui,
  lib,
};

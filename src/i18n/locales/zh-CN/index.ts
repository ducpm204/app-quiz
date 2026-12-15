import type { Messages } from '../../types.ts';
import { common } from './common.ts';
import { account } from './account.ts';
import { auth } from './auth.ts';
import { onboarding } from './onboarding.ts';
import { home } from './home.ts';
import { quiz } from './quiz.ts';
import { profile } from './profile.ts';
import { dialogue } from './dialogue.ts';

export const zhCN: Messages = {
  ...common,
  ...account,
  ...auth,
  ...onboarding,
  ...home,
  ...quiz,
  ...profile,
  ...dialogue,
};

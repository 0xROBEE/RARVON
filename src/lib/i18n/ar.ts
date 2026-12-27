import { arRegistry } from './ar-registry';
import { arUi } from './ar-ui';

export const ar: Record<string, string> = { ...arRegistry, ...arUi };

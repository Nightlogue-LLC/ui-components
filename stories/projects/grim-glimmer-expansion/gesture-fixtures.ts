import {
  createGestureDemonstration,
  createGuidedTutorialDialog,
  destroyGuidedTutorialDialog,
  type GestureDemonstrationOptions,
} from '../../../src/projects/grim-glimmer/index.js';
import { V4_LESSONS } from '../grim-glimmer-v4/howto-proposal.js';
import { overlayHost } from '../grim-glimmer-v4/overlay-primitives.js';
import { openDialog } from '../../../src/components/dialog/index.js';

/**
 * The existing How to Play with its placeholder zoom illustration swapped for the shared gesture
 * demonstration. Lesson text, practice board and navigation are the accepted ones, unchanged.
 */
export function createHowToWithGestures(options: GestureDemonstrationOptions = {}) {
  const root = overlayHost() as HTMLElement & { cleanup?: () => void };
  const lessons = V4_LESSONS.map((lesson) =>
    lesson.title === 'Zoom with two fingers'
      ? {
          ...lesson,
          boardLabel: 'Gesture demonstration; zoom is supported on 15 by 15 boards',
          illustration: createGestureDemonstration({
            ...options,
            showTitle: false,
            title: 'Touch gestures',
          }).element,
        }
      : lesson,
  );
  const dialog = createGuidedTutorialDialog({
    title: 'How to Play',
    lessons,
    presentation: 'editorial',
    reducedMotion: options.reducedMotion,
    initialLesson: lessons.findIndex((lesson) => lesson.title === 'Zoom with two fingers'),
    onDone: () => undefined,
  });
  dialog.classList.add('gg-v4-howto');
  root.append(dialog);
  queueMicrotask(() => {
    if (root.isConnected) openDialog(dialog);
  });
  root.cleanup = () => destroyGuidedTutorialDialog(dialog);
  return root;
}

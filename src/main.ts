import { RiverGame } from './game';

async function bootstrap(): Promise<void> {
  const canvas = document.getElementById('game-canvas') as HTMLCanvasElement | null;
  if (!canvas) {
    throw new Error('Missing #game-canvas element');
  }

  const game = new RiverGame(canvas);
  window.game = game.getHandle();

  try {
    await Promise.race([
      document.fonts?.ready ?? Promise.resolve(),
      new Promise((resolve) => setTimeout(resolve, 600)),
    ]);
  } catch {
    // Proceed even if fonts API is unavailable
  }

  await game.init();
}

void bootstrap();

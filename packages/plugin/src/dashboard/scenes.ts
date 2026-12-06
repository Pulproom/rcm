import { memoryLocationTranslationRecords } from "../translation.js";
import { orderStoryMemories, isScene, storyScenes, sceneNumbers } from "@rcm/shared";
export { orderStoryMemories, isScene, storyScenes, sceneNumbers };
import { isRecognitionMemory } from "@rcm/shared";

export { sceneLocator, type SceneRef } from "@rcm/shared";

/** The latest active scenes, newest first. */
export const recentScenes = (memories: any[], count: number): any[] =>
  storyScenes(memories).filter((memory) => memory.active !== false).slice(-count).reverse();

export { actScenes, pickFrames } from "@rcm/shared";

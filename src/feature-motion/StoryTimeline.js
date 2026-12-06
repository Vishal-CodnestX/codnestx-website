export class StoryTimeline {
  constructor(story) {
    if (story.scenes.length !== 6 || story.duration !== 14) throw new Error('Feature stories require six scenes over fourteen seconds.');
    story.scenes.forEach((scene, index) => {
      if (scene.end <= scene.start || scene.start !== (index ? story.scenes[index - 1].end : 0)) throw new Error(`Non-contiguous story: ${story.id}`);
    });
    if (story.scenes.at(-1).end !== story.duration) throw new Error('Story must end at its declared duration.');
    this.story = story;
  }
  sceneAt(time) {
    return Math.max(0, this.story.scenes.findLastIndex(scene => scene.start <= Math.min(time, this.story.duration)));
  }
  progressAt(time, index) {
    const scene = this.story.scenes[index];
    return Math.max(0, Math.min(1, (time - scene.start) / (scene.end - scene.start)));
  }
}

export const formatNumber = (value, currency = false) => `${currency ? '₹' : ''}${new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(Math.round(value))}`;

import { useEffect } from 'react';
import { makeMutable, useFrameCallback } from 'react-native-reanimated';
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets';
import ThreadStats from '../../modules/thread-stats';
import { now } from './now';

// The numbers live on the UI thread. So they still move on the screen while
// JavaScript is busy, and they do not need React.

const SAMPLE_TIME = 100;
export const SAMPLES = 70;
// JavaScript reports every 100 ms. After this time, it is frozen.
const FROZEN_AFTER = 260;

export type TestResult = {
  // Frames per second on the UI thread.
  fps: number;
  lateFrames: number;
  // The longest time between two frames of JavaScript.
  jsPause: number;
};

export const live = {
  uiFps: makeMutable(0),
  jsFps: makeMutable(0),
  // Percent of one CPU core.
  uiLoad: makeMutable(0),
  jsLoad: makeMutable(0),
  memory: makeMutable(0),
  // The best frame rate so far, for example 60, 90 or 120.
  refreshRate: makeMutable(60),
  history: makeMutable<{ ui: number[]; js: number[] }>({ ui: [], js: [] }),
};

const jsReport = makeMutable({ fps: 0, count: 0 });
let jsPause = 0;

const meter = makeMutable({
  frames: 0,
  time: 0,
  samples: 0,
  shortestFrame: 1000 / 60,
  jsCount: 0,
  jsReportedAt: 0,
  test: { frames: 0, time: 0, lateFrames: 0 },
});

const onFrame = (timestamp: number, frameTime: number) => {
  'worklet';
  const m = meter.value;
  m.frames += 1;
  m.time += frameTime;
  if (frameTime > 7 && frameTime < m.shortestFrame) m.shortestFrame = frameTime;

  if (jsReport.value.count !== m.jsCount) {
    m.jsCount = jsReport.value.count;
    m.jsReportedAt = timestamp;
  }

  const { test } = m;
  test.frames += 1;
  test.time += frameTime;
  if (frameTime > m.shortestFrame * 1.6) test.lateFrames += 1;

  if (m.time < SAMPLE_TIME) return;

  const isFrozen = timestamp - m.jsReportedAt > FROZEN_AFTER;
  const ui = (1000 * m.frames) / m.time;
  const js = isFrozen ? 0 : jsReport.value.fps;
  const { history } = live;
  history.value = {
    ui: [...history.value.ui.slice(1 - SAMPLES), ui],
    js: [...history.value.js.slice(1 - SAMPLES), js],
  };
  m.samples += 1;
  m.frames = 0;
  m.time = 0;

  // Numbers that change 10 times per second are hard to read.
  if (m.samples % 3 !== 0) return;
  const last = history.value.ui.slice(-3);
  live.uiFps.value = last.reduce((sum, fps) => sum + fps, 0) / last.length;
  live.jsFps.value = js;
  live.refreshRate.value =
    m.shortestFrame < 9.5 ? 120 : m.shortestFrame < 13 ? 90 : 60;
};

const useJsFps = () =>
  useEffect(() => {
    let frames = 0;
    let count = 0;
    let startedAt = now();
    let previous = startedAt;
    let handle = requestAnimationFrame(function onJsFrame(time) {
      frames += 1;
      jsPause = Math.max(jsPause, time - previous);
      previous = time;
      const passed = time - startedAt;
      if (passed >= SAMPLE_TIME) {
        count += 1;
        jsReport.value = { fps: (1000 * frames) / passed, count };
        frames = 0;
        startedAt = time;
      }
      handle = requestAnimationFrame(onJsFrame);
    });
    return () => cancelAnimationFrame(handle);
  }, []);

const useThreadLoad = () =>
  useEffect(() => {
    let last = { ...ThreadStats.sample(), at: now() };
    const interval = setInterval(() => {
      const next = { ...ThreadStats.sample(), at: now() };
      const time = next.at - last.at;
      live.uiLoad.value = (100 * (next.ui - last.ui)) / time;
      live.jsLoad.value = (100 * (next.js - last.js)) / time;
      live.memory.value = next.memory;
      last = next;
    }, 500);
    return () => clearInterval(interval);
  }, []);

export const useMonitor = () => {
  useFrameCallback(({ timestamp, timeSincePreviousFrame }) => {
    if (timeSincePreviousFrame) onFrame(timestamp, timeSincePreviousFrame);
  });
  useJsFps();
  useThreadLoad();
};

export const startTest = () => {
  jsPause = 0;
  scheduleOnUI(() => {
    'worklet';
    meter.value.test = { frames: 0, time: 0, lateFrames: 0 };
  });
};

export const finishTest = (onResult: (result: TestResult) => void) => {
  const report = (result: Omit<TestResult, 'jsPause'>) =>
    onResult({ ...result, jsPause });

  scheduleOnUI(() => {
    'worklet';
    const { frames, time, lateFrames } = meter.value.test;
    scheduleOnRN(report, {
      fps: (1000 * frames) / time,
      lateFrames,
    });
  });
};

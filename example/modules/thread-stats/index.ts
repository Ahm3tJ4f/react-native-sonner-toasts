import { requireNativeModule } from 'expo';

type ThreadStats = {
  // CPU time in milliseconds since the start, and the memory of the app in MB.
  sample: () => { js: number; ui: number; memory: number };
};

// Call `sample` from JavaScript. It reads the thread that it runs on as `js`.
export default requireNativeModule<ThreadStats>('ThreadStats');

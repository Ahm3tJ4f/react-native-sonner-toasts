# React Native Sonner

[![npm version](https://img.shields.io/npm/v/react-native-sonner-toasts)](https://www.npmjs.com/package/react-native-sonner-toasts)
[![npm downloads](https://img.shields.io/npm/dm/react-native-sonner-toasts)](https://www.npmjs.com/package/react-native-sonner-toasts)
[![license](https://img.shields.io/npm/l/react-native-sonner-toasts)](https://github.com/Ahm3tJ4f/react-native-sonner-toasts/blob/main/LICENSE)
[![bundle size](https://img.shields.io/bundlephobia/minzip/react-native-sonner-toasts)](https://bundlephobia.com/package/react-native-sonner-toasts)
[![tree shaking](https://badgen.net/bundlephobia/tree-shaking/react-native-sonner-toasts)](https://bundlephobia.com/package/react-native-sonner-toasts)
[![GitHub stars](https://img.shields.io/github/stars/Ahm3tJ4f/react-native-sonner-toasts)](https://github.com/Ahm3tJ4f/react-native-sonner-toasts/stargazers)

A Sonner port for React Native. Lightweight (13.5kb), zero runtime dependencies, with the exact feel of Sonner toasts.

It works on iOS and Android.

## Installation

```sh
npm install react-native-sonner-toasts
```

```sh
yarn add react-native-sonner-toasts
```

### Safe area

On React Native 0.89 and later, you do not need anything else.

On older versions, the library uses [`react-native-safe-area-context`](https://github.com/AppAndFlow/react-native-safe-area-context) if your app has it. If your app does not have it, set the `offset` prop to keep the toasts away from the notch.

## Usage

Add the `<Toaster />` component once at the root of your app, then call `toast()` from anywhere.

```tsx
import { Toaster, toast } from 'react-native-sonner-toasts';

export default function App() {
  return (
    <>
      <YourApp />
      <Toaster />
    </>
  );
}

function YourApp() {
  return (
    <Button
      title="Show toast"
      onPress={() => toast('Hello from react-native-sonner-toasts!')}
    />
  );
}
```

## API

### `<Toaster />`

Render this once near the root of your app.

| Prop                      | Type                            | Default             | Description                                                                                                                        |
| ------------------------- | ------------------------------- | ------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `position`                | `'top' \| 'bottom'`             | `'bottom'`          | Where toasts appear.                                                                                                               |
| `visibleToasts`           | `number`                        | `3`                 | How many toasts are visible at once.                                                                                               |
| `gap`                     | `number`                        | `12`                | Gap between stacked toasts.                                                                                                        |
| `offset`                  | `number`                        | `40` or `inset + 8` | Distance from the top or bottom edge.                                                                                              |
| `theme`                   | `'light' \| 'dark' \| 'system'` | `'light'`           | Color theme.                                                                                                                       |
| `duration`                | `number`                        | `3000`              | Default duration for auto-closing toasts. Use `Infinity` to keep a toast on screen forever.                                        |
| `expand`                  | `boolean`                       | `false`             | Toasts start expanded. While expanded, auto-close timers pause. A tap collapses an expanded stack, and expands two or more toasts. |
| `closeButton`             | `boolean`                       | `false`             | Show a close button on every toast.                                                                                                |
| `swipeToDismissDirection` | `'left' \| 'up'`                | `'left'`            | `'left'` dismisses with a swipe to the left or right. `'up'` dismisses with a swipe up or down.                                    |

### `toast(message, options?)`

Show a simple toast.

```tsx
import { toast } from 'react-native-sonner-toasts';

toast('Event created', {
  description: 'It will be visible in your calendar.',
  duration: 4000,
});
```

| Option        | Type                   | Default                        | Description                                                                   |
| ------------- | ---------------------- | ------------------------------ | ----------------------------------------------------------------------------- |
| `id`          | `number`               | A new number                   | Use the `id` of an open toast to update it.                                   |
| `description` | `ReactNode`            |                                | Text below the message.                                                       |
| `duration`    | `number`               | `duration` of `<Toaster />`    | Time in milliseconds before the toast closes. Use `Infinity` to keep it open. |
| `icon`        | `ReactNode`            |                                | Shown before the message.                                                     |
| `closeButton` | `boolean \| ReactNode` | `closeButton` of `<Toaster />` | `true` shows the default button. An element replaces it.                      |
| `dismissible` | `boolean`              | `true`                         | `false` turns off the swipe. It is always off while a promise toast loads.    |
| `styles`      | `object`               |                                | See [Styling](#styling).                                                      |
| `onDismiss`   | `() => void`           |                                | Called when the user or `toast.dismiss()` closes the toast.                   |
| `onAutoClose` | `() => void`           |                                | Called when the toast closes because its `duration` ended.                    |

`toast()` returns the `id` of the toast. Use it to update the toast.

```tsx
const id = toast('Uploading...', { duration: Infinity });

toast('Uploaded!', { id, duration: 3000 });
```

An update keeps every option that you do not set. Without `duration: 3000`, the toast in this example stays open.

### `toast.custom(jsx, options?)`

Show a fully custom toast.

```tsx
toast.custom(
  <View style={{ padding: 16 }}>
    <Text>Custom toast content</Text>
  </View>,
  { duration: 5000 }
);
```

### `toast.promise(promise, options?)`

Show a loading toast while a promise resolves.

```tsx
toast.promise(
  fetch('/api/save').then((res) => res.json()),
  {
    loading: 'Saving...',
    success: 'Saved!',
    error: 'Could not save.',
  }
);
```

You can also use functions for dynamic messages.

```tsx
toast.promise(loadUser(), {
  loading: 'Loading user...',
  success: (data) => `Hello, ${data.name}!`,
  error: 'Failed to load user.',
});
```

A function `description` runs when the promise resolves. It gets the same data as the message.

```tsx
toast.promise(loadUser(), {
  loading: 'Loading user...',
  description: (data) => `id: ${data.id}`,
  success: 'Loaded!',
});
```

`finally` runs when the promise settles, whether it resolved or rejected.

```tsx
toast.promise(saveData(), {
  loading: 'Saving...',
  success: 'Saved!',
  error: 'Could not save.',
  finally: () => console.log('done'),
});
```

The returned object contains the toast id and an `unwrap` function to access the original promise.

```tsx
const { id, unwrap } = toast.promise(saveData(), { success: 'Saved!' });
const data = await unwrap();
```

### `toast.dismiss(id?)`

Dismiss a toast by id. If no id is given, all toasts are dismissed.

```tsx
const id = toast('Hello');
toast.dismiss(id);

// Dismiss everything
toast.dismiss();
```

### Toasts in a `Modal`

A React Native `Modal` covers your app and its toasts. Add another `<Toaster />` inside the `Modal`.

```tsx
<Modal visible={visible}>
  <ModalContent />
  <Toaster />
</Modal>
```

## Styling

Pass `styles` in the toast options to override parts of the toast.

```tsx
toast('Hello', {
  styles: {
    toast: { backgroundColor: '#000' },
    title: { color: '#fff' },
  },
});
```

Available style keys: `toastContainer`, `toast`, `toastContent`, `textContainer`, `title`, `description`, `closeButton`, `closeButtonIcon`.

## Contributing

- [Development workflow](CONTRIBUTING.md#development-workflow)
- [Sending a pull request](CONTRIBUTING.md#sending-a-pull-request)
- [Code of conduct](CODE_OF_CONDUCT.md)

## License

MIT

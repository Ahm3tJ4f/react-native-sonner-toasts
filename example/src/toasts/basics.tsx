import { ArrowUUpLeft, Sparkle, Tray, X } from 'phosphor-react-native';
import { toast } from 'react-native-sonner-toasts';
import { isOpen, track } from '../stats/analytics';
import { getPalette } from '../theme';
import {
  Action,
  DrawnCheck,
  failure,
  IconBadge,
  look,
  pillLook,
  Spinner,
  success,
} from './parts';

const wait = (ms: number) =>
  new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });

export const showDefault = () =>
  toast(
    'Event created',
    track('Default', { description: 'Tomorrow at 10:00' })
  );

export const showSuccess = () => {
  success();
  toast(
    'Changes saved',
    track('Success', {
      description: 'Everyone on the team can see them.',
      icon: <DrawnCheck />,
      styles: look(),
    })
  );
};

export const showError = () => {
  const { red } = getPalette();
  failure();
  const id = toast(
    'Card declined',
    track('Error', {
      description: 'Your bank did not accept it.',
      duration: 6000,
      icon: (
        <IconBadge color={red}>
          <X size={18} color={red} weight="bold" />
        </IconBadge>
      ),
      closeButton: (
        <Action
          label="Retry"
          onPress={() => {
            toast.dismiss(id);
            showPromise();
          }}
        />
      ),
      styles: look(),
    })
  );
};

export const showUndo = () => {
  const { soft, ui } = getPalette();
  const id = toast(
    'Message archived',
    track('Undo', {
      duration: 5000,
      icon: (
        <IconBadge color={soft}>
          <Tray size={19} color={soft} weight="bold" />
        </IconBadge>
      ),
      closeButton: (
        <Action
          label="Undo"
          color={ui}
          onPress={() =>
            toast('Message is back', {
              id,
              duration: 2000,
              closeButton: false,
              icon: (
                <IconBadge color={ui}>
                  <ArrowUUpLeft size={19} color={ui} weight="bold" />
                </IconBadge>
              ),
            })
          }
        />
      ),
      styles: look(),
    })
  );
};

// Works the first time, and fails the second time.
let willFail = false;

export const showPromise = () => {
  const { red } = getPalette();
  const isFailing = willFail;
  willFail = !willFail;

  toast.promise(
    async () => {
      await wait(1800);
      if (isFailing) throw new Error('No connection');
      return { name: 'Leyla' };
    },
    track('Promise', {
      loading: 'Signing in',
      icon: (
        <IconBadge color={getPalette().soft}>
          <Spinner />
        </IconBadge>
      ),
      styles: look(),
      success: (user: { name: string }) => {
        success();
        return { message: `Welcome back, ${user.name}`, icon: <DrawnCheck /> };
      },
      error: (reason: Error) => {
        failure();
        return {
          message: 'Could not sign in',
          description: reason.message,
          icon: (
            <IconBadge color={red}>
              <X size={18} color={red} weight="bold" />
            </IconBadge>
          ),
        };
      },
    })
  );
};

export const showCloseButton = () => {
  const { ui, soft, fill } = getPalette();
  toast(
    'A new version is ready',
    track('Close button', {
      description: 'It installs tonight, while you sleep.',
      duration: Infinity,
      closeButton: true,
      icon: (
        <IconBadge color={ui}>
          <Sparkle size={19} color={ui} weight="fill" />
        </IconBadge>
      ),
      styles: {
        ...look(),
        closeButton: {
          width: 30,
          height: 30,
          borderRadius: 15,
          backgroundColor: fill,
        },
        closeButtonIcon: { color: soft },
      },
    })
  );
};

export const showPill = () => {
  success();
  toast(
    'Link copied',
    track('Compact', { duration: 1800, styles: pillLook() })
  );
};

export const showStack = async () => {
  const { amber, ui } = getPalette();
  const styles = look();
  toast(
    'Storage almost full',
    track('Stack', {
      description:
        'Old videos use the most space. Move them to the cloud to get 14 GB back.',
      duration: 12000,
      icon: (
        <IconBadge color={amber}>
          <Tray size={19} color={amber} weight="bold" />
        </IconBadge>
      ),
      styles,
    })
  );
  await wait(260);
  toast(
    'Backup finished',
    track('Stack', {
      description: '2,418 photos',
      duration: 12000,
      icon: <DrawnCheck />,
      styles,
    })
  );
  await wait(260);
  toast(
    'Tap here to open the stack',
    track('Stack', {
      duration: 12000,
      icon: (
        <IconBadge color={ui} size={30}>
          <Sparkle size={16} color={ui} weight="fill" />
        </IconBadge>
      ),
      styles,
    })
  );
};

export const showUpdates = async () => {
  const options = track('Update', {
    duration: Infinity,
    styles: pillLook(),
  });
  const id = toast('Starts in 5', options);
  for (const seconds of [4, 3, 2, 1]) {
    await wait(700);
    if (!isOpen(id)) return;
    toast(`Starts in ${seconds}`, { id });
  }
  await wait(700);
  if (!isOpen(id)) return;
  success();
  toast('Go!', { id, duration: 1500 });
};

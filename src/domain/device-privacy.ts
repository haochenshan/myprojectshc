import type { ActorRole } from './role-authorization';

type DeviceViewWithBorrower = {
  borrowerId?: string | null;
};

export function projectDeviceViewForRole<T extends DeviceViewWithBorrower>(
  deviceView: T,
  role: ActorRole,
): T {
  if (role === 'admin') {
    return deviceView;
  }

  return {
    ...deviceView,
    borrowerId: null,
  };
}

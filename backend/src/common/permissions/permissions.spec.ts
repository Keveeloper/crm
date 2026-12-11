import { hasPermission, permissionsForRole } from './permissions.js';

describe('permissions', () => {
  it('admin puede todo', () => {
    expect(
      hasPermission({ role: 'admin', permissions: {} }, 'users', 'delete'),
    ).toBe(true);
  });

  it('ventas edita candidatos pero no ve usuarios', () => {
    const user = {
      role: 'sales' as const,
      permissions: permissionsForRole('sales'),
    };
    expect(hasPermission(user, 'leads', 'edit')).toBe(true);
    expect(hasPermission(user, 'leads', 'delete')).toBe(false);
    expect(hasPermission(user, 'users', 'view')).toBe(false);
  });

  it('integración puede crear candidatos y no tocar usuarios', () => {
    const user = {
      role: 'integration' as const,
      permissions: permissionsForRole('integration'),
    };
    expect(hasPermission(user, 'leads', 'edit')).toBe(true);
    expect(hasPermission(user, 'users', 'edit')).toBe(false);
  });
});

import { describe, it, expect } from 'vitest';
import { canTransitionMaintenance } from '@/lib/status';
import { roleHome } from '@/lib/auth';

describe('Status transitions & role routing', () => {
  it('prevents non-owners from approving or rejecting quotes', () => {
    expect(canTransitionMaintenance('quoted', 'approved', 'owner')).toBe(true);
    expect(canTransitionMaintenance('quoted', 'rejected', 'owner')).toBe(true);
    expect(canTransitionMaintenance('quoted', 'approved', 'provider')).toBe(false);
    expect(canTransitionMaintenance('quoted', 'approved', 'agent')).toBe(false);
  });

  it('allows providers only approved -> in_progress -> completed', () => {
    expect(canTransitionMaintenance('approved', 'in_progress', 'provider')).toBe(true);
    expect(canTransitionMaintenance('in_progress', 'completed', 'provider')).toBe(true);
    expect(canTransitionMaintenance('submitted', 'completed', 'provider')).toBe(false);
    expect(canTransitionMaintenance('completed', 'closed', 'provider')).toBe(false);
  });

  it('maps roles to canonical dashboards', () => {
    expect(roleHome('owner')).toBe('/owner/dashboard');
    expect(roleHome('admin')).toBe('/admin/dashboard');
    expect(roleHome('agent')).toBe('/agent/dashboard');
    expect(roleHome('provider')).toBe('/provider/dashboard');
  });
});

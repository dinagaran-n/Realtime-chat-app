import { useMemo } from 'react';

export function usePermissions(user) {
  const permissions = useMemo(() => {
    if (!user) return { canUpdate: () => false, isAdmin: false, isEditor: false, isViewer: false };

    const role = user.role;
    const isAdmin  = role === 'Admin';
    const isEditor = role === 'Editor';
    const isViewer = role === 'Viewer';

    return {
      isAdmin,
      isEditor,
      isViewer,
      // RBAC rules:
      // Admins can do anything
      // Editors can update roles but NOT to Admin
      // Viewers can't update anything
      canUpdate: (targetRole, targetName) => {
        // Dinagaran is protected globally
        if (targetName === 'Dinagaran') return false;
        
        if (isAdmin) return true;
        if (isEditor) return targetRole !== 'Admin';
        return false;
      },
      canAddUser: isAdmin,
    };
  }, [user]);

  return permissions;
}

import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { LayoutDashboard, Users, Building2 } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { authApi } from '../../services/auth.api';
import { AppShell, NavGroupConfig } from './AppShell';
import { getInitials } from '../../utils/string';

export const AdminLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [usersCount, setUsersCount] = useState<number>(0);

  useEffect(() => {
    let isMounted = true;
    authApi
      .getAllUsers()
      .then((res) => {
        if (isMounted && res.data?.users) {
          setUsersCount(res.data.users.length);
        }
      })
      .catch(() => { });
    return () => {
      isMounted = false;
    };
  }, [location.pathname]);

  const navGroups: NavGroupConfig[] = [
    {
      title: 'ĐỘI NGŨ & CRM',
      items: [
        {
          id: 'leads',
          label: 'Customer List',
          path: '/leads',
          icon: Building2,
          isActive: location.pathname.startsWith('/leads'),
          badgeText: 'CRM',
          badgeTone: 'emerald',
        },
        {
          id: 'users',
          label: 'Quản Trị Nhân Viên',
          path: '/users',
          icon: Users,
          isActive: location.pathname.startsWith('/users'),
          badgeText: usersCount > 0 ? String(usersCount) : undefined,
          badgeTone: 'neutral',
        },
      ],
    },
    {
      title: 'TỔNG QUAN',
      items: [
        {
          id: 'overview',
          label: 'Tổng Quan Doanh Số',
          path: '/dashboard',
          icon: LayoutDashboard,
          isActive: location.pathname.startsWith('/dashboard') || location.pathname === '/admin',
          badgeTone: 'dot',
        },
      ],
    },
  ];

  return (
    <AppShell
      workspaceLabel="ADMIN CONTROL HUB"
      homePath="/leads"
      navGroups={navGroups}
      userDisplayName={user?.fullName || 'Quản trị viên'}
      userAvatarText={getInitials(user?.fullName, 'AD')}
      userRoleSubtitle="Quản trị viên"
      avatarTone="navy"
      onLogout={logout}
    />
  );
};

export default AdminLayout;

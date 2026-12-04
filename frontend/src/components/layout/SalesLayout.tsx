import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { LayoutDashboard, Building2 } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { leadApi } from '../../services/lead.api';
import { AppShell, NavGroupConfig } from './AppShell';
import { getInitials } from '../../utils/string';

export const SalesLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [leadsCount, setLeadsCount] = useState<number>(0);

  useEffect(() => {
    let isMounted = true;
    leadApi
      .getLeads({ page: 1, limit: 1 })
      .then((res) => {
        if (isMounted && typeof res.total === 'number') {
          setLeadsCount(res.total);
        }
      })
      .catch(() => {});
    return () => {
      isMounted = false;
    };
  }, [location.pathname]);

  const navGroups: NavGroupConfig[] = [
    {
      title: 'TIẾP CẬN NHÀ HÀNG',
      items: [
        {
          id: 'my-leads',
          label: 'Leads Của Tôi',
          path: '/workspace/leads',
          icon: Building2,
          isActive:
            location.pathname.startsWith('/workspace/leads') ||
            location.pathname.startsWith('/leads'),
          badgeText: `${leadsCount} leads`,
          badgeTone: 'sky',
        },
      ],
    },
    {
      title: 'TỔNG QUAN CÁ NHÂN',
      items: [
        {
          id: 'workspace',
          label: 'Tổng Quan Hiệu Suất',
          path: '/workspace/dashboard',
          icon: LayoutDashboard,
          isActive: location.pathname.startsWith('/workspace/dashboard'),
          badgeTone: 'dot',
        },
      ],
    },
  ];

  return (
    <AppShell
      workspaceLabel="SALES REP WORKSPACE"
      homePath="/workspace/leads"
      navGroups={navGroups}
      userDisplayName={user?.fullName || 'Chuyên Viên Sales'}
      userAvatarText={getInitials(user?.fullName, 'SR')}
      userRoleSubtitle="Chuyên viên Sales"
      avatarTone="sky"
      onLogout={logout}
    />
  );
};

export default SalesLayout;

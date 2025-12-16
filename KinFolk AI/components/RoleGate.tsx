import React from 'react';
import { View } from 'react-native';
import { useAuth } from '../contexts/AuthContext';

type Props = {
  children: React.ReactNode;
  fallback?: React.ReactNode;
};

export default function RoleGate({ children, fallback = null }: Props) {
  const { user } = useAuth();

  // Only show if user is admin
  if (!user || user.role !== 'admin') {
    return <>{fallback}</>;
  }

  return <>{children}</>;
}

// Usage example:
// <RoleGate>
//   <Text>Only admins see this</Text>
// </RoleGate>
// frontend/src/routes/AppRoutes.jsx
import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import ProtectedRoute from './ProtectedRoute';

import AuthLayout from '../layouts/AuthLayout';
import DashboardLayout from '../layouts/DashboardLayout';

import LoginPage from '../pages/LoginPage';
import RegisterPage from '../pages/RegisterPage';
import DashboardPage from '../pages/DashboardPage';
import TicketsPage from '../pages/TicketsPage';
import CreateTicketPage from '../pages/CreateTicketPage';
import TicketDetailsPage from '../pages/TicketDetailsPage';
import AssetsPage from '../pages/AssetsPage';
import CreateAssetPage from '../pages/CreateAssetPage';
import AssetDetailsPage from '../pages/AssetDetailsPage';
import NetworkPage from '../pages/NetworkPage';
import CreateNetworkDevicePage from '../pages/CreateNetworkDevicePage';
import NetworkDeviceDetailsPage from '../pages/NetworkDeviceDetailsPage';
import KbPage from '../pages/KbPage';
import KbDetailsPage from '../pages/KbDetailsPage';
import ReportsPage from '../pages/ReportsPage';
import ProfilePage from '../pages/ProfilePage';
import NotificationsPage from '../pages/NotificationsPage';

const AppRoutes = () => {
  return (
    <Routes>
      {/* Public Auth Routes */}
      <Route element={<AuthLayout />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>

      {/* Protected Dashboard Routes */}
      <Route
        element={
          <ProtectedRoute>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/dashboard" element={<DashboardPage />} />
        
        {/* Support Tickets Module */}
        <Route path="/tickets" element={<TicketsPage />} />
        <Route path="/tickets/new" element={<CreateTicketPage />} />
        <Route path="/tickets/:id" element={<TicketDetailsPage />} />

        {/* Knowledge Base Module */}
        <Route path="/kb" element={<KbPage />} />
        <Route path="/kb/:id" element={<KbDetailsPage />} />
        
        {/* ITAM Assets Module */}
        <Route
          path="/assets"
          element={
            <ProtectedRoute allowedRoles={['ADMIN', 'IT_MANAGER', 'TECHNICIAN']}>
              <AssetsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/assets/new"
          element={
            <ProtectedRoute allowedRoles={['ADMIN', 'IT_MANAGER', 'TECHNICIAN']}>
              <CreateAssetPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/assets/:id"
          element={
            <ProtectedRoute allowedRoles={['ADMIN', 'IT_MANAGER', 'TECHNICIAN']}>
              <AssetDetailsPage />
            </ProtectedRoute>
          }
        />
        
        {/* Network Infrastructure Module */}
        <Route
          path="/network"
          element={
            <ProtectedRoute allowedRoles={['ADMIN', 'IT_MANAGER', 'TECHNICIAN']}>
              <NetworkPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/network/new"
          element={
            <ProtectedRoute allowedRoles={['ADMIN', 'IT_MANAGER', 'TECHNICIAN']}>
              <CreateNetworkDevicePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/network/:id"
          element={
            <ProtectedRoute allowedRoles={['ADMIN', 'IT_MANAGER', 'TECHNICIAN']}>
              <NetworkDeviceDetailsPage />
            </ProtectedRoute>
          }
        />

        {/* Reports & Analytics Module */}
        <Route
          path="/reports"
          element={
            <ProtectedRoute allowedRoles={['ADMIN', 'IT_MANAGER', 'TECHNICIAN']}>
              <ReportsPage />
            </ProtectedRoute>
          }
        />
        
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/notifications" element={<NotificationsPage />} />

        {/* Fallbacks */}
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Route>
    </Routes>
  );
};

export default AppRoutes;

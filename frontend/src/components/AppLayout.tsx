import {
  AppShell,
  Avatar,
  Badge,
  Box,
  Button,
  Divider,
  Group,
  NavLink,
  Stack,
  Text,
  ThemeIcon,
} from '@mantine/core';
import { BarChart3, Leaf, LogOut, Sprout } from 'lucide-react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

export function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  return (
    <AppShell
      navbar={{ width: 256, breakpoint: 'sm' }}
      padding="lg"
      styles={{
        main: { backgroundColor: '#F5F7F2', minHeight: '100vh' },
        navbar: {
          backgroundColor: '#FFFFFF',
          borderRight: '1px solid #E3EBE1',
        },
      }}
    >
      <AppShell.Navbar p="md">
        <Stack justify="space-between" h="100%">
          <Stack gap="lg">
            <Group gap="sm" px="xs" py={4}>
              <ThemeIcon size={38} radius="md" color="forest" variant="filled">
                <Leaf size={20} />
              </ThemeIcon>
              <Box>
                <Text fw={700} size="sm" c="forest.8" lh={1.2}>
                  Garden IoT
                </Text>
                <Text size="xs" c="dimmed">
                  Smart Agriculture
                </Text>
              </Box>
            </Group>

            <Stack gap={4}>
              <Text size="xs" fw={600} c="dimmed" px="xs" tt="uppercase">
                Workspace
              </Text>
              <NavLink
                label="My Gardens"
                leftSection={<Sprout size={18} />}
                active={
                  location.pathname === '/' ||
                  location.pathname.startsWith('/gardens')
                }
                onClick={() => navigate('/')}
                style={{ borderRadius: 10 }}
              />
              <NavLink
                label="Revenue Overview"
                leftSection={<BarChart3 size={18} />}
                active={location.pathname === '/revenue'}
                onClick={() => navigate('/revenue')}
                style={{ borderRadius: 10 }}
              />
            </Stack>
          </Stack>

          <Stack gap="sm">
            <Divider color="#E3EBE1" />
            <Group gap="sm" px="xs">
              <Avatar color="forest" radius="xl" size="md">
                {user?.name?.charAt(0).toUpperCase() ?? 'U'}
              </Avatar>
              <Box style={{ flex: 1, minWidth: 0 }}>
                <Group gap={6} wrap="nowrap">
                  <Text size="sm" fw={600} truncate>
                    {user?.name}
                  </Text>
                  <Badge
                    size="xs"
                    color={user?.role === 'ADMIN' ? 'forest' : 'lime'}
                    variant="light"
                  >
                    {user?.role}
                  </Badge>
                </Group>
                <Text size="xs" c="dimmed" truncate>
                  {user?.email}
                </Text>
              </Box>
            </Group>
            <Button
              variant="light"
              color="red"
              leftSection={<LogOut size={16} />}
              onClick={() => {
                logout();
                navigate('/login');
              }}
              fullWidth
            >
              Sign out
            </Button>
          </Stack>
        </Stack>
      </AppShell.Navbar>

      <AppShell.Main>
        <Box maw={1220} mx="auto">
          <Outlet />
        </Box>
      </AppShell.Main>
    </AppShell>
  );
}

import {
  Box,
  Button,
  Center,
  Paper,
  PasswordInput,
  SegmentedControl,
  Stack,
  Text,
  TextInput,
  ThemeIcon,
  Title,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { Leaf } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

export function LoginPage() {
  const { user, login, register } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (user) {
    return <Navigate to="/" replace />;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login(email, password);
        notifications.show({
          title: 'Welcome back',
          message: 'Signed in successfully',
          color: 'forest',
        });
      } else {
        await register(name, email, password);
        notifications.show({
          title: 'Account created',
          message: 'Welcome to Garden IoT System',
          color: 'forest',
        });
      }
      navigate('/', { replace: true });
    } catch (err) {
      notifications.show({
        title: mode === 'login' ? 'Sign in failed' : 'Registration failed',
        message: err instanceof Error ? err.message : 'Something went wrong',
        color: 'red',
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Center mih="100vh" p="md" style={{ backgroundColor: '#F5F7F2' }}>
      <Paper
        w="100%"
        maw={420}
        p="xl"
        withBorder
        className="garden-card"
      >
        <Stack gap="lg">
          <Stack align="center" gap="xs">
            <ThemeIcon size={54} radius="xl" color="forest" variant="filled">
              <Leaf size={28} />
            </ThemeIcon>
            <Title order={2} c="forest.8">
              Garden IoT System
            </Title>
            <Text size="sm" c="dimmed" ta="center">
              Manage smart gardens, crops, sales & live IoT sensors
            </Text>
          </Stack>

          <SegmentedControl
            fullWidth
            value={mode}
            onChange={(val) => setMode(val as 'login' | 'register')}
            data={[
              { label: 'Sign in', value: 'login' },
              { label: 'Create account', value: 'register' },
            ]}
          />

          <Box component="form" onSubmit={handleSubmit}>
            <Stack gap="md">
              {mode === 'register' && (
                <TextInput
                  label="Full Name"
                  placeholder="Alice Nguyen"
                  required
                  value={name}
                  onChange={(e) => setName(e.currentTarget.value)}
                />
              )}
              <TextInput
                label="Email"
                placeholder="you@example.com"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.currentTarget.value)}
              />
              <PasswordInput
                label="Password"
                placeholder="At least 8 characters"
                required
                value={password}
                onChange={(e) => setPassword(e.currentTarget.value)}
              />
              <Button
                type="submit"
                fullWidth
                size="md"
                loading={submitting}
                mt="xs"
              >
                {mode === 'login' ? 'Sign in' : 'Create account'}
              </Button>
            </Stack>
          </Box>
        </Stack>
      </Paper>
    </Center>
  );
}

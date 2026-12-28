import {
  ActionIcon,
  Badge,
  Button,
  Card,
  Center,
  Group,
  Loader,
  Modal,
  Select,
  SimpleGrid,
  Stack,
  Switch,
  Text,
  TextInput,
  ThemeIcon,
  Title,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import {
  Cpu,
  Droplets,
  Lightbulb,
  Plus,
  Radio,
  Thermometer,
  Trash2,
} from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { io } from 'socket.io-client';
import { API_BASE_URL, apiRequest } from '../../api/client';
import type {
  IoTDevice,
  LedControlInput,
  LedState,
  SensorReading,
  SensorStats,
  TelemetryEvent,
} from '../../api/types';
import { useAuth } from '../../auth/AuthContext';

interface Props {
  gardenId: string;
}

export function IoTMonitorTab({ gardenId }: Props) {
  const { token } = useAuth();
  const [devices, setDevices] = useState<IoTDevice[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string | null>(null);
  const [readings, setReadings] = useState<SensorReading[]>([]);
  const [stats, setStats] = useState<SensorStats | null>(null);
  const [wsConnected, setWsConnected] = useState(false);
  const [loading, setLoading] = useState(true);

  const [addModalOpen, setAddModalOpen] = useState(false);
  const [newDeviceIdentifier, setNewDeviceIdentifier] = useState('');
  const [savingDevice, setSavingDevice] = useState(false);

  const [leds, setLeds] = useState<{
    red: LedState;
    yellow: LedState;
    green: LedState;
  }>({
    red: 'OFF',
    yellow: 'OFF',
    green: 'OFF',
  });
  const [sendingLed, setSendingLed] = useState(false);

  const fetchDevices = useCallback(async () => {
    setLoading(true);
    try {
      const list = await apiRequest<IoTDevice[]>(
        `/devices?gardenId=${gardenId}`,
      );
      setDevices(list);
      setSelectedDeviceId((prev) =>
        prev && list.some((d) => d.id === prev) ? prev : (list[0]?.id ?? null),
      );
    } catch (err) {
      notifications.show({
        title: 'Failed to load devices',
        message: err instanceof Error ? err.message : 'Unknown error',
        color: 'red',
      });
    } finally {
      setLoading(false);
    }
  }, [gardenId]);

  const fetchSensorHistory = useCallback(async () => {
    if (!selectedDeviceId) {
      setReadings([]);
      setStats(null);
      return;
    }
    try {
      const [history, statsRes] = await Promise.all([
        apiRequest<SensorReading[]>(
          `/sensor-data?deviceId=${selectedDeviceId}&limit=30`,
        ),
        apiRequest<SensorStats>(
          `/sensor-data/stats?deviceId=${selectedDeviceId}`,
        ),
      ]);
      // Sắp xếp tăng dần theo thời gian để vẽ LineChart từ trái sang phải
      setReadings([...history].reverse());
      setStats(statsRes);
    } catch (err) {
      notifications.show({
        title: 'Failed to load sensor data',
        message: err instanceof Error ? err.message : 'Unknown error',
        color: 'red',
      });
    }
  }, [selectedDeviceId]);

  useEffect(() => {
    void fetchDevices();
  }, [fetchDevices]);

  useEffect(() => {
    void fetchSensorHistory();
  }, [fetchSensorHistory]);

  // Kết nối Socket.IO /realtime để nhận telemetry realtime từ Wokwi/ESP32
  useEffect(() => {
    if (!token) return;

    const socket = io(`${API_BASE_URL}/realtime`, {
      auth: { token },
      transports: ['websocket'],
    });

    socket.on('connect', () => {
      setWsConnected(true);
      socket.emit('subscribe_garden', { gardenId });
    });

    socket.on('disconnect', () => {
      setWsConnected(false);
    });

    socket.on('telemetry', (event: TelemetryEvent) => {
      if (event.gardenId !== gardenId) return;
      if (selectedDeviceId && event.deviceId !== selectedDeviceId) return;

      const reading: SensorReading = {
        id: event.id,
        deviceId: event.deviceId,
        deviceIdentifier: event.deviceIdentifier,
        temperature: event.temperature,
        humidity: event.humidity,
        recordedAt: event.recordedAt,
      };
      setReadings((prev) => [...prev.slice(-29), reading]);
    });

    return () => {
      socket.emit('unsubscribe_garden', { gardenId });
      socket.disconnect();
    };
  }, [gardenId, selectedDeviceId, token]);

  async function handleAddDevice(e: FormEvent) {
    e.preventDefault();
    setSavingDevice(true);
    try {
      const created = await apiRequest<IoTDevice>('/devices', {
        method: 'POST',
        body: JSON.stringify({
          gardenId,
          deviceIdentifier: newDeviceIdentifier,
        }),
      });
      notifications.show({
        title: 'Device registered',
        message: `Registered "${created.deviceIdentifier}"`,
        color: 'forest',
      });
      setAddModalOpen(false);
      setNewDeviceIdentifier('');
      setSelectedDeviceId(created.id);
      await fetchDevices();
    } catch (err) {
      notifications.show({
        title: 'Registration failed',
        message: err instanceof Error ? err.message : 'Unknown error',
        color: 'red',
      });
    } finally {
      setSavingDevice(false);
    }
  }

  async function handleDeleteDevice(device: IoTDevice) {
    if (!window.confirm(`Delete device "${device.deviceIdentifier}"?`)) return;
    try {
      await apiRequest<void>(`/devices/${device.id}`, { method: 'DELETE' });
      notifications.show({
        title: 'Device removed',
        message: `"${device.deviceIdentifier}" deleted`,
        color: 'forest',
      });
      await fetchDevices();
    } catch (err) {
      notifications.show({
        title: 'Delete failed',
        message: err instanceof Error ? err.message : 'Unknown error',
        color: 'red',
      });
    }
  }

  async function sendLedCommand(patch: LedControlInput) {
    if (!selectedDeviceId) return;
    setSendingLed(true);
    try {
      await apiRequest(
        `/environment-control/devices/${selectedDeviceId}/leds`,
        {
          method: 'POST',
          body: JSON.stringify(patch),
        },
      );
      setLeds((prev) => ({ ...prev, ...patch }));
      notifications.show({
        title: 'LED command sent',
        message: Object.entries(patch)
          .map(([k, v]) => `${k.toUpperCase()}: ${v}`)
          .join(', '),
        color: 'forest',
      });
    } catch (err) {
      notifications.show({
        title: 'Command failed',
        message: err instanceof Error ? err.message : 'Unknown error',
        color: 'red',
      });
    } finally {
      setSendingLed(false);
    }
  }

  const latest = readings[readings.length - 1] ?? null;
  const selectedDevice =
    devices.find((d) => d.id === selectedDeviceId) ?? null;

  const chartData = readings.map((r) => ({
    time: new Date(r.recordedAt).toLocaleTimeString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }),
    temperature: Number(r.temperature),
    humidity: Number(r.humidity),
  }));

  if (loading) {
    return (
      <Center py="xl">
        <Loader color="forest" />
      </Center>
    );
  }

  return (
    <Stack gap="lg">
      <Group justify="space-between" align="center">
        <Group gap="sm">
          <Title order={4} c="forest.8">
            IoT Monitor &amp; LED Control
          </Title>
          <Badge
            color={wsConnected ? 'forest' : 'gray'}
            variant="light"
            leftSection={<Radio size={12} />}
          >
            {wsConnected ? 'Live Socket.IO' : 'Disconnected'}
          </Badge>
        </Group>

        <Group gap="sm">
          {devices.length > 0 && (
            <Select
              w={240}
              value={selectedDeviceId}
              onChange={(val) => setSelectedDeviceId(val)}
              data={devices.map((d) => ({
                value: d.id,
                label: d.deviceIdentifier,
              }))}
              leftSection={<Cpu size={15} />}
            />
          )}
          {selectedDevice && (
            <ActionIcon
              color="red"
              variant="light"
              size="lg"
              onClick={() => handleDeleteDevice(selectedDevice)}
              aria-label="Delete device"
            >
              <Trash2 size={16} />
            </ActionIcon>
          )}
          <Button
            leftSection={<Plus size={16} />}
            onClick={() => setAddModalOpen(true)}
          >
            Register Device
          </Button>
        </Group>
      </Group>

      {devices.length === 0 ? (
        <Card className="garden-card" p="xl">
          <Stack align="center" gap="sm">
            <ThemeIcon size={48} radius="xl" variant="light" color="forest">
              <Cpu size={24} />
            </ThemeIcon>
            <Title order={5}>No IoT devices registered</Title>
            <Text size="sm" c="dimmed">
              Register an ESP32 device (e.g. &quot;esp32-demo-01&quot;) to receive live telemetry and control LEDs.
            </Text>
          </Stack>
        </Card>
      ) : (
        <>
          <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="md">
            <Card className="garden-card" p="lg">
              <Group justify="space-between">
                <Text size="xs" fw={600} c="dimmed" tt="uppercase">
                  Live Temperature
                </Text>
                <ThemeIcon size={34} radius="md" variant="light" color="orange">
                  <Thermometer size={18} />
                </ThemeIcon>
              </Group>
              <Title order={2} mt={8} c="forest.8">
                {latest ? `${Number(latest.temperature).toFixed(1)} °C` : '—'}
              </Title>
              <Text size="xs" c="dimmed" mt={4}>
                24h Avg: {stats?.temperature.avg ? `${stats.temperature.avg} °C` : '—'}
              </Text>
            </Card>

            <Card className="garden-card" p="lg">
              <Group justify="space-between">
                <Text size="xs" fw={600} c="dimmed" tt="uppercase">
                  Live Humidity
                </Text>
                <ThemeIcon size={34} radius="md" variant="light" color="cyan">
                  <Droplets size={18} />
                </ThemeIcon>
              </Group>
              <Title order={2} mt={8} c="forest.8">
                {latest ? `${Number(latest.humidity).toFixed(1)} %` : '—'}
              </Title>
              <Text size="xs" c="dimmed" mt={4}>
                24h Avg: {stats?.humidity.avg ? `${stats.humidity.avg} %` : '—'}
              </Text>
            </Card>

            <Card className="garden-card" p="lg">
              <Group justify="space-between" mb="xs">
                <Text size="xs" fw={600} c="dimmed" tt="uppercase">
                  LED Control (MQTT)
                </Text>
                <ThemeIcon size={34} radius="md" variant="light" color="forest">
                  <Lightbulb size={18} />
                </ThemeIcon>
              </Group>
              <Stack gap="xs">
                <Group justify="space-between">
                  <Text size="sm" fw={500}>
                    Red LED
                  </Text>
                  <Switch
                    color="red"
                    checked={leds.red === 'ON'}
                    disabled={sendingLed}
                    onChange={(e) =>
                      void sendLedCommand({
                        red: e.currentTarget.checked ? 'ON' : 'OFF',
                      })
                    }
                  />
                </Group>
                <Group justify="space-between">
                  <Text size="sm" fw={500}>
                    Yellow LED
                  </Text>
                  <Switch
                    color="yellow"
                    checked={leds.yellow === 'ON'}
                    disabled={sendingLed}
                    onChange={(e) =>
                      void sendLedCommand({
                        yellow: e.currentTarget.checked ? 'ON' : 'OFF',
                      })
                    }
                  />
                </Group>
                <Group justify="space-between">
                  <Text size="sm" fw={500}>
                    Green LED
                  </Text>
                  <Switch
                    color="green"
                    checked={leds.green === 'ON'}
                    disabled={sendingLed}
                    onChange={(e) =>
                      void sendLedCommand({
                        green: e.currentTarget.checked ? 'ON' : 'OFF',
                      })
                    }
                  />
                </Group>
              </Stack>
            </Card>
          </SimpleGrid>

          <Card className="garden-card" p="lg">
            <Group justify="space-between" mb="md">
              <Title order={5} c="forest.8">
                Realtime Sensor Stream ({selectedDevice?.deviceIdentifier})
              </Title>
              {latest && (
                <Text size="xs" c="dimmed">
                  Last update: {new Date(latest.recordedAt).toLocaleTimeString('vi-VN')}
                </Text>
              )}
            </Group>
            {chartData.length === 0 ? (
              <Text size="sm" c="dimmed" ta="center" py="lg">
                Waiting for telemetry from MQTT broker...
              </Text>
            ) : (
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E3EBE1" />
                  <XAxis dataKey="time" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="temperature"
                    name="Temperature (°C)"
                    stroke="#E8590C"
                    strokeWidth={2.5}
                    dot={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="humidity"
                    name="Humidity (%)"
                    stroke="#245C45"
                    strokeWidth={2.5}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </Card>
        </>
      )}

      <Modal
        opened={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        title="Register IoT Device"
        centered
      >
        <form onSubmit={handleAddDevice}>
          <Stack gap="md">
            <TextInput
              label="Device Identifier (MQTT-safe)"
              placeholder="e.g. esp32-demo-01"
              required
              value={newDeviceIdentifier}
              onChange={(e) => setNewDeviceIdentifier(e.currentTarget.value)}
            />
            <Group justify="flex-end">
              <Button variant="default" onClick={() => setAddModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" loading={savingDevice}>
                Register
              </Button>
            </Group>
          </Stack>
        </form>
      </Modal>
    </Stack>
  );
}

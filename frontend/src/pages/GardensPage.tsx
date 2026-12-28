import {
  ActionIcon,
  Badge,
  Button,
  Card,
  Center,
  Group,
  Loader,
  Modal,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
  ThemeIcon,
  Title,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import {
  ArrowRight,
  Cpu,
  Pencil,
  Plus,
  ShoppingBag,
  Sprout,
  Trash2,
} from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiRequest } from '../api/client';
import type { Garden } from '../api/types';
import { useAuth } from '../auth/AuthContext';

export function GardensPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [gardens, setGardens] = useState<Garden[]>([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingGarden, setEditingGarden] = useState<Garden | null>(null);
  const [name, setName] = useState('');
  const [saving, setSaving] = useState(false);

  const fetchGardens = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiRequest<Garden[]>('/gardens');
      setGardens(data);
    } catch (err) {
      notifications.show({
        title: 'Failed to load gardens',
        message: err instanceof Error ? err.message : 'Unknown error',
        color: 'red',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchGardens();
  }, [fetchGardens]);

  function openCreate() {
    setEditingGarden(null);
    setName('');
    setModalOpen(true);
  }

  function openEdit(garden: Garden) {
    setEditingGarden(garden);
    setName(garden.name);
    setModalOpen(true);
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingGarden) {
        await apiRequest<Garden>(`/gardens/${editingGarden.id}`, {
          method: 'PUT',
          body: JSON.stringify({ name }),
        });
        notifications.show({
          title: 'Garden updated',
          message: `Renamed to "${name}"`,
          color: 'forest',
        });
      } else {
        await apiRequest<Garden>('/gardens', {
          method: 'POST',
          body: JSON.stringify({ name }),
        });
        notifications.show({
          title: 'Garden created',
          message: `"${name}" is ready`,
          color: 'forest',
        });
      }
      setModalOpen(false);
      await fetchGardens();
    } catch (err) {
      notifications.show({
        title: 'Save failed',
        message: err instanceof Error ? err.message : 'Unknown error',
        color: 'red',
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(garden: Garden) {
    if (
      !window.confirm(
        `Delete garden "${garden.name}"? Vegetables and devices in this garden will also be removed (historical sales are preserved).`,
      )
    ) {
      return;
    }
    try {
      await apiRequest<void>(`/gardens/${garden.id}`, { method: 'DELETE' });
      notifications.show({
        title: 'Garden deleted',
        message: `"${garden.name}" removed`,
        color: 'forest',
      });
      await fetchGardens();
    } catch (err) {
      notifications.show({
        title: 'Delete failed',
        message: err instanceof Error ? err.message : 'Unknown error',
        color: 'red',
      });
    }
  }

  const totalVegetables = gardens.reduce(
    (sum, g) => sum + (g._count?.vegetables ?? 0),
    0,
  );
  const totalDevices = gardens.reduce(
    (sum, g) => sum + (g._count?.devices ?? 0),
    0,
  );
  const totalSales = gardens.reduce(
    (sum, g) => sum + (g._count?.sales ?? 0),
    0,
  );

  return (
    <Stack gap="lg">
      <Group justify="space-between" align="flex-end">
        <div>
          <Title order={2} c="forest.8">
            {user?.role === 'ADMIN' ? 'All Gardens' : 'My Gardens'}
          </Title>
          <Text size="sm" c="dimmed">
            Select a garden to manage crops, record sales, and monitor live ESP32 sensors.
          </Text>
        </div>
        <Button leftSection={<Plus size={16} />} onClick={openCreate}>
          New Garden
        </Button>
      </Group>

      <SimpleGrid cols={{ base: 1, sm: 2, md: 4 }} spacing="md">
        <Card className="garden-card" p="md">
          <Text size="xs" fw={600} c="dimmed" tt="uppercase">
            Total Gardens
          </Text>
          <Title order={2} mt={4} c="forest.8">
            {gardens.length}
          </Title>
        </Card>
        <Card className="garden-card" p="md">
          <Text size="xs" fw={600} c="dimmed" tt="uppercase">
            Crop Varieties
          </Text>
          <Title order={2} mt={4} c="forest.7">
            {totalVegetables}
          </Title>
        </Card>
        <Card className="garden-card" p="md">
          <Text size="xs" fw={600} c="dimmed" tt="uppercase">
            IoT Devices
          </Text>
          <Title order={2} mt={4} c="forest.7">
            {totalDevices}
          </Title>
        </Card>
        <Card className="garden-card" p="md">
          <Text size="xs" fw={600} c="dimmed" tt="uppercase">
            Sales Recorded
          </Text>
          <Title order={2} mt={4} c="forest.7">
            {totalSales}
          </Title>
        </Card>
      </SimpleGrid>

      {loading ? (
        <Center py="xl">
          <Loader color="forest" />
        </Center>
      ) : gardens.length === 0 ? (
        <Card className="garden-card" p="xl">
          <Stack align="center" gap="sm">
            <ThemeIcon size={50} radius="xl" variant="light" color="forest">
              <Sprout size={26} />
            </ThemeIcon>
            <Title order={4}>No gardens yet</Title>
            <Text size="sm" c="dimmed">
              Create your first smart garden to start tracking vegetables and IoT sensors.
            </Text>
            <Button leftSection={<Plus size={16} />} onClick={openCreate} mt="xs">
              Create Garden
            </Button>
          </Stack>
        </Card>
      ) : (
        <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="md">
          {gardens.map((garden) => (
            <Card
              key={garden.id}
              className="garden-card garden-card-hover"
              p="lg"
            >
              <Stack justify="space-between" h="100%" gap="md">
                <Stack gap="xs">
                  <Group justify="space-between" align="flex-start" wrap="nowrap">
                    <Group gap="sm" wrap="nowrap" style={{ minWidth: 0 }}>
                      <ThemeIcon size={38} radius="md" variant="light" color="forest">
                        <Sprout size={20} />
                      </ThemeIcon>
                      <div style={{ minWidth: 0 }}>
                        <Text fw={700} size="md" truncate>
                          {garden.name}
                        </Text>
                        {garden.owner && (
                          <Text size="xs" c="dimmed" truncate>
                            Owner: {garden.owner.name}
                          </Text>
                        )}
                      </div>
                    </Group>
                    <Group gap={4} wrap="nowrap">
                      <ActionIcon
                        variant="subtle"
                        color="gray"
                        onClick={() => openEdit(garden)}
                        aria-label="Edit garden"
                      >
                        <Pencil size={15} />
                      </ActionIcon>
                      <ActionIcon
                        variant="subtle"
                        color="red"
                        onClick={() => handleDelete(garden)}
                        aria-label="Delete garden"
                      >
                        <Trash2 size={15} />
                      </ActionIcon>
                    </Group>
                  </Group>

                  <Group gap="xs" mt="xs">
                    <Badge
                      variant="light"
                      color="forest"
                      leftSection={<Sprout size={12} />}
                    >
                      {garden._count?.vegetables ?? 0} crops
                    </Badge>
                    <Badge
                      variant="light"
                      color="teal"
                      leftSection={<Cpu size={12} />}
                    >
                      {garden._count?.devices ?? 0} devices
                    </Badge>
                    <Badge
                      variant="light"
                      color="lime"
                      leftSection={<ShoppingBag size={12} />}
                    >
                      {garden._count?.sales ?? 0} sales
                    </Badge>
                  </Group>
                </Stack>

                <Button
                  variant="light"
                  color="forest"
                  rightSection={<ArrowRight size={15} />}
                  onClick={() => navigate(`/gardens/${garden.id}`)}
                  fullWidth
                >
                  Open Garden
                </Button>
              </Stack>
            </Card>
          ))}
        </SimpleGrid>
      )}

      <Modal
        opened={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingGarden ? 'Edit Garden' : 'Create New Garden'}
        centered
      >
        <form onSubmit={handleSave}>
          <Stack gap="md">
            <TextInput
              label="Garden Name"
              placeholder="e.g. Rooftop Hydroponic Garden"
              required
              value={name}
              onChange={(e) => setName(e.currentTarget.value)}
            />
            <Group justify="flex-end">
              <Button variant="default" onClick={() => setModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" loading={saving}>
                {editingGarden ? 'Save Changes' : 'Create'}
              </Button>
            </Group>
          </Stack>
        </form>
      </Modal>
    </Stack>
  );
}

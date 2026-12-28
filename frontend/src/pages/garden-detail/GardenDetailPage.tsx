import {
  Button,
  Center,
  Group,
  Loader,
  Stack,
  Tabs,
  Text,
  Title,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import {
  ArrowLeft,
  BarChart3,
  Cpu,
  ShoppingCart,
  Sprout,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { apiRequest } from '../../api/client';
import type { Garden } from '../../api/types';
import { IoTMonitorTab } from './IoTMonitorTab';
import { RevenueTab } from './RevenueTab';
import { SalesTab } from './SalesTab';
import { VegetablesTab } from './VegetablesTab';

export function GardenDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [garden, setGarden] = useState<Garden | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    apiRequest<Garden>(`/gardens/${id}`)
      .then((data) => setGarden(data))
      .catch((err) => {
        notifications.show({
          title: 'Cannot load garden',
          message: err instanceof Error ? err.message : 'Unknown error',
          color: 'red',
        });
        navigate('/');
      })
      .finally(() => setLoading(false));
  }, [id, navigate]);

  if (loading || !garden || !id) {
    return (
      <Center py="xl">
        <Loader color="forest" />
      </Center>
    );
  }

  return (
    <Stack gap="lg">
      <Group justify="space-between" align="flex-end">
        <div>
          <Button
            variant="subtle"
            size="xs"
            leftSection={<ArrowLeft size={14} />}
            onClick={() => navigate('/')}
            px={0}
            mb={4}
          >
            Back to Gardens
          </Button>
          <Title order={2} c="forest.8">
            {garden.name}
          </Title>
          {garden.owner && (
            <Text size="sm" c="dimmed">
              Owner: {garden.owner.name} ({garden.owner.email})
            </Text>
          )}
        </div>
      </Group>

      <Tabs defaultValue="iot" variant="pills" radius="md">
        <Tabs.List mb="md">
          <Tabs.Tab value="iot" leftSection={<Cpu size={16} />}>
            IoT &amp; LED Control
          </Tabs.Tab>
          <Tabs.Tab value="vegetables" leftSection={<Sprout size={16} />}>
            Vegetables
          </Tabs.Tab>
          <Tabs.Tab value="sales" leftSection={<ShoppingCart size={16} />}>
            Sales
          </Tabs.Tab>
          <Tabs.Tab value="revenue" leftSection={<BarChart3 size={16} />}>
            Revenue
          </Tabs.Tab>
        </Tabs.List>

        <Tabs.Panel value="iot">
          <IoTMonitorTab gardenId={id} />
        </Tabs.Panel>
        <Tabs.Panel value="vegetables">
          <VegetablesTab gardenId={id} />
        </Tabs.Panel>
        <Tabs.Panel value="sales">
          <SalesTab gardenId={id} />
        </Tabs.Panel>
        <Tabs.Panel value="revenue">
          <RevenueTab gardenId={id} />
        </Tabs.Panel>
      </Tabs>
    </Stack>
  );
}

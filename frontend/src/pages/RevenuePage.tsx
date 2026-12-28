import {
  Card,
  Center,
  Group,
  Loader,
  SegmentedControl,
  SimpleGrid,
  Stack,
  Table,
  Text,
  Title,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useCallback, useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { apiRequest, formatCurrency } from '../api/client';
import type {
  RevenueByGardenResponse,
  RevenuePeriod,
  RevenueSummary,
} from '../api/types';

export function RevenuePage() {
  const [period, setPeriod] = useState<RevenuePeriod>('month');
  const [summary, setSummary] = useState<RevenueSummary | null>(null);
  const [byGarden, setByGarden] = useState<RevenueByGardenResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [sumRes, byGardenRes] = await Promise.all([
        apiRequest<RevenueSummary>(`/revenue/summary?period=${period}`),
        apiRequest<RevenueByGardenResponse>('/revenue/by-garden'),
      ]);
      setSummary(sumRes);
      setByGarden(byGardenRes);
    } catch (err) {
      notifications.show({
        title: 'Failed to load revenue',
        message: err instanceof Error ? err.message : 'Unknown error',
        color: 'red',
      });
    } finally {
      setLoading(false);
    }
  }, [period]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const chartData = (byGarden?.items ?? []).map((item) => ({
    name: item.gardenName,
    revenue: Number(item.totalRevenue),
    sales: item.saleCount,
  }));

  return (
    <Stack gap="lg">
      <Group justify="space-between" align="flex-end">
        <div>
          <Title order={2} c="forest.8">
            Revenue Overview
          </Title>
          <Text size="sm" c="dimmed">
            Aggregated sales performance across all accessible gardens.
          </Text>
        </div>
        <SegmentedControl
          value={period}
          onChange={(val) => setPeriod(val as RevenuePeriod)}
          data={[
            { label: 'Today', value: 'day' },
            { label: 'This Week', value: 'week' },
            { label: 'This Month', value: 'month' },
          ]}
        />
      </Group>

      {loading ? (
        <Center py="xl">
          <Loader color="forest" />
        </Center>
      ) : (
        <>
          <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
            <Card className="garden-card" p="lg">
              <Text size="xs" fw={600} c="dimmed" tt="uppercase">
                Total Revenue ({period})
              </Text>
              <Title order={2} mt={6} c="forest.8">
                {formatCurrency(summary?.totalRevenue ?? 0)}
              </Title>
            </Card>
            <Card className="garden-card" p="lg">
              <Text size="xs" fw={600} c="dimmed" tt="uppercase">
                Completed Sales ({period})
              </Text>
              <Title order={2} mt={6} c="forest.7">
                {summary?.saleCount ?? 0}
              </Title>
            </Card>
          </SimpleGrid>

          <Card className="garden-card" p="lg">
            <Title order={4} mb="md" c="forest.8">
              Revenue by Garden (All Time)
            </Title>
            {chartData.length === 0 ? (
              <Text size="sm" c="dimmed" ta="center" py="lg">
                No sales data recorded yet.
              </Text>
            ) : (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E3EBE1" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip
                    formatter={(val) => formatCurrency(Number(val ?? 0))}
                  />
                  <Bar
                    dataKey="revenue"
                    name="Revenue"
                    fill="#245C45"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </Card>

          <Card className="garden-card" p="lg">
            <Title order={4} mb="md" c="forest.8">
              Breakdown Table
            </Title>
            <Table highlightOnHover>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>Garden</Table.Th>
                  <Table.Th>Sales Count</Table.Th>
                  <Table.Th ta="right">Total Revenue</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {(byGarden?.items ?? []).map((item, idx) => (
                  <Table.Tr key={`${item.gardenId ?? 'deleted'}-${idx}`}>
                    <Table.Td fw={500}>
                      {item.gardenName}
                      {!item.gardenId && (
                        <Text span size="xs" c="dimmed" ml={6}>
                          (deleted)
                        </Text>
                      )}
                    </Table.Td>
                    <Table.Td>{item.saleCount}</Table.Td>
                    <Table.Td ta="right" fw={600} c="forest.8">
                      {formatCurrency(item.totalRevenue)}
                    </Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </Card>
        </>
      )}
    </Stack>
  );
}

import {
  Card,
  Center,
  Group,
  Loader,
  SegmentedControl,
  SimpleGrid,
  Stack,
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
import { apiRequest, formatCurrency } from '../../api/client';
import type {
  RevenueBreakdown,
  RevenuePeriod,
  RevenueSummary,
} from '../../api/types';

interface Props {
  gardenId: string;
}

export function RevenueTab({ gardenId }: Props) {
  const [period, setPeriod] = useState<RevenuePeriod>('month');
  const [summary, setSummary] = useState<RevenueSummary | null>(null);
  const [breakdown, setBreakdown] = useState<RevenueBreakdown | null>(null);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [sumRes, breakRes] = await Promise.all([
        apiRequest<RevenueSummary>(
          `/revenue/summary?period=${period}&gardenId=${gardenId}`,
        ),
        apiRequest<RevenueBreakdown>(
          `/revenue/breakdown?groupBy=${period === 'month' ? 'day' : period}&gardenId=${gardenId}`,
        ),
      ]);
      setSummary(sumRes);
      setBreakdown(breakRes);
    } catch (err) {
      notifications.show({
        title: 'Failed to load revenue',
        message: err instanceof Error ? err.message : 'Unknown error',
        color: 'red',
      });
    } finally {
      setLoading(false);
    }
  }, [gardenId, period]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const chartData = (breakdown?.items ?? []).map((item) => ({
    date: new Date(item.bucket).toLocaleDateString('vi-VN'),
    revenue: Number(item.totalRevenue),
    sales: item.saleCount,
  }));

  return (
    <Stack gap="lg">
      <Group justify="space-between">
        <Title order={4} c="forest.8">
          Garden Revenue Analytics
        </Title>
        <SegmentedControl
          value={period}
          onChange={(val) => setPeriod(val as RevenuePeriod)}
          data={[
            { label: 'Day', value: 'day' },
            { label: 'Week', value: 'week' },
            { label: 'Month', value: 'month' },
          ]}
        />
      </Group>

      {loading ? (
        <Center py="lg">
          <Loader color="forest" />
        </Center>
      ) : (
        <>
          <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
            <Card className="garden-card" p="lg">
              <Text size="xs" fw={600} c="dimmed" tt="uppercase">
                Revenue ({period})
              </Text>
              <Title order={2} mt={6} c="forest.8">
                {formatCurrency(summary?.totalRevenue ?? 0)}
              </Title>
            </Card>
            <Card className="garden-card" p="lg">
              <Text size="xs" fw={600} c="dimmed" tt="uppercase">
                Transactions ({period})
              </Text>
              <Title order={2} mt={6} c="forest.7">
                {summary?.saleCount ?? 0}
              </Title>
            </Card>
          </SimpleGrid>

          <Card className="garden-card" p="lg">
            <Title order={5} mb="md" c="forest.8">
              Last 30 Days Breakdown
            </Title>
            {chartData.length === 0 ? (
              <Text size="sm" c="dimmed" ta="center" py="lg">
                No sales in the last 30 days.
              </Text>
            ) : (
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E3EBE1" />
                  <XAxis dataKey="date" />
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
        </>
      )}
    </Stack>
  );
}

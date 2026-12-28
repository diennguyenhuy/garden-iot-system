import {
  ActionIcon,
  Badge,
  Button,
  Card,
  Center,
  Divider,
  Group,
  Loader,
  NumberInput,
  Select,
  Stack,
  Table,
  Text,
  Title,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { Plus, ShoppingCart, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { apiRequest, formatCurrency } from '../../api/client';
import type { Sale, Vegetable } from '../../api/types';

interface Props {
  gardenId: string;
}

interface DraftItem {
  vegetableId: string;
  quantity: number;
}

export function SalesTab({ gardenId }: Props) {
  const [vegetables, setVegetables] = useState<Vegetable[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [loading, setLoading] = useState(true);
  const [draftItems, setDraftItems] = useState<DraftItem[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [vegs, saleList] = await Promise.all([
        apiRequest<Vegetable[]>(`/vegetables?gardenId=${gardenId}`),
        apiRequest<Sale[]>(`/sales?gardenId=${gardenId}`),
      ]);
      setVegetables(vegs);
      setSales(saleList);
    } catch (err) {
      notifications.show({
        title: 'Failed to load sales data',
        message: err instanceof Error ? err.message : 'Unknown error',
        color: 'red',
      });
    } finally {
      setLoading(false);
    }
  }, [gardenId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const vegMap = new Map(vegetables.map((v) => [v.id, v]));

  function addRow() {
    const usedIds = new Set(draftItems.map((i) => i.vegetableId));
    const nextVeg = vegetables.find(
      (v) => !usedIds.has(v.id) && v.quantityImported - v.quantitySold > 0,
    );
    if (!nextVeg) {
      notifications.show({
        title: 'No available crops',
        message: 'All in-stock vegetables are already added.',
        color: 'yellow',
      });
      return;
    }
    setDraftItems([...draftItems, { vegetableId: nextVeg.id, quantity: 1 }]);
  }

  function updateRow(index: number, patch: Partial<DraftItem>) {
    setDraftItems((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, ...patch } : item)),
    );
  }

  function removeRow(index: number) {
    setDraftItems((prev) => prev.filter((_, idx) => idx !== index));
  }

  const estimatedTotal = draftItems.reduce((sum, item) => {
    const veg = vegMap.get(item.vegetableId);
    return sum + (veg ? Number(veg.sellingPrice) * item.quantity : 0);
  }, 0);

  async function handleCreateSale(e: FormEvent) {
    e.preventDefault();
    if (draftItems.length === 0) return;

    setSubmitting(true);
    try {
      await apiRequest<Sale>('/sales', {
        method: 'POST',
        body: JSON.stringify({
          gardenId,
          items: draftItems,
        }),
      });
      notifications.show({
        title: 'Sale recorded',
        message: `Total ${formatCurrency(estimatedTotal)} saved atomically`,
        color: 'forest',
      });
      setDraftItems([]);
      await loadData();
    } catch (err) {
      notifications.show({
        title: 'Sale failed',
        message: err instanceof Error ? err.message : 'Unknown error',
        color: 'red',
      });
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <Center py="xl">
        <Loader color="forest" />
      </Center>
    );
  }

  return (
    <Stack gap="lg">
      <Card className="garden-card" p="lg">
        <form onSubmit={handleCreateSale}>
          <Stack gap="md">
            <Group justify="space-between">
              <Title order={4} c="forest.8">
                Record New Sale
              </Title>
              <Button
                variant="light"
                size="xs"
                leftSection={<Plus size={14} />}
                onClick={addRow}
                disabled={vegetables.length === 0}
              >
                Add Item
              </Button>
            </Group>

            {draftItems.length === 0 ? (
              <Text size="sm" c="dimmed">
                Click &quot;Add Item&quot; to build a multi-item sale order.
              </Text>
            ) : (
              <Stack gap="sm">
                {draftItems.map((item, idx) => {
                  const veg = vegMap.get(item.vegetableId);
                  const maxQty = veg
                    ? Math.max(1, veg.quantityImported - veg.quantitySold)
                    : 1;
                  return (
                    <Group key={idx} align="flex-end" wrap="nowrap">
                      <Select
                        label={idx === 0 ? 'Vegetable' : undefined}
                        style={{ flex: 2 }}
                        value={item.vegetableId}
                        onChange={(val) =>
                          val && updateRow(idx, { vegetableId: val })
                        }
                        data={vegetables.map((v) => ({
                          value: v.id,
                          label: `${v.name} (Stock: ${v.quantityImported - v.quantitySold} — ${formatCurrency(v.sellingPrice)})`,
                        }))}
                      />
                      <NumberInput
                        label={idx === 0 ? 'Quantity' : undefined}
                        min={1}
                        max={maxQty}
                        allowDecimal={false}
                        w={110}
                        value={item.quantity}
                        onChange={(val) =>
                          updateRow(idx, { quantity: Number(val) || 1 })
                        }
                      />
                      <Text fw={600} w={120} ta="right" pb={8}>
                        {formatCurrency(
                          veg ? Number(veg.sellingPrice) * item.quantity : 0,
                        )}
                      </Text>
                      <ActionIcon
                        color="red"
                        variant="subtle"
                        mb={4}
                        onClick={() => removeRow(idx)}
                      >
                        <Trash2 size={16} />
                      </ActionIcon>
                    </Group>
                  );
                })}
                <Divider />
                <Group justify="space-between">
                  <Text fw={700} size="md">
                    Estimated Total:{' '}
                    <Text span c="forest.8" fw={700}>
                      {formatCurrency(estimatedTotal)}
                    </Text>
                  </Text>
                  <Button
                    type="submit"
                    leftSection={<ShoppingCart size={16} />}
                    loading={submitting}
                  >
                    Complete Sale
                  </Button>
                </Group>
              </Stack>
            )}
          </Stack>
        </form>
      </Card>

      <Card className="garden-card" p="lg">
        <Title order={4} mb="md" c="forest.8">
          Sales History
        </Title>
        {sales.length === 0 ? (
          <Text size="sm" c="dimmed" ta="center" py="md">
            No sales recorded for this garden yet.
          </Text>
        ) : (
          <Table highlightOnHover>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Sold At</Table.Th>
                <Table.Th>Items (Snapshot Price)</Table.Th>
                <Table.Th ta="right">Total Amount</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {sales.map((sale) => (
                <Table.Tr key={sale.id}>
                  <Table.Td>{new Date(sale.soldAt).toLocaleString()}</Table.Td>
                  <Table.Td>
                    <Group gap={6}>
                      {sale.items.map((item) => (
                        <Badge key={item.id} variant="light" color="forest">
                          {item.vegetableName} × {item.quantity} (
                          {formatCurrency(item.unitPrice)})
                        </Badge>
                      ))}
                    </Group>
                  </Table.Td>
                  <Table.Td ta="right" fw={700} c="forest.8">
                    {formatCurrency(sale.totalAmount)}
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        )}
      </Card>
    </Stack>
  );
}

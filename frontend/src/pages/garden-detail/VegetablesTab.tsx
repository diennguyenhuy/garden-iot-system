import {
  ActionIcon,
  Badge,
  Button,
  Card,
  Center,
  Group,
  Loader,
  Modal,
  NumberInput,
  Stack,
  Table,
  Text,
  TextInput,
  Title,
  Tooltip,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { DollarSign, History, Pencil, Plus, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { apiRequest, formatCurrency } from '../../api/client';
import type { Vegetable, VegetablePriceHistoryResponse } from '../../api/types';

interface Props {
  gardenId: string;
}

export function VegetablesTab({ gardenId }: Props) {
  const [vegetables, setVegetables] = useState<Vegetable[]>([]);
  const [loading, setLoading] = useState(true);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Vegetable | null>(null);
  const [name, setName] = useState('');
  const [quantityImported, setQuantityImported] = useState<number>(0);
  const [sellingPrice, setSellingPrice] = useState<number>(10000);
  const [saving, setSaving] = useState(false);

  const [priceModalVeg, setPriceModalVeg] = useState<Vegetable | null>(null);
  const [newPrice, setNewPrice] = useState<number>(0);
  const [historyData, setHistoryData] =
    useState<VegetablePriceHistoryResponse | null>(null);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const fetchVegetables = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiRequest<Vegetable[]>(
        `/vegetables?gardenId=${gardenId}`,
      );
      setVegetables(data);
    } catch (err) {
      notifications.show({
        title: 'Failed to load vegetables',
        message: err instanceof Error ? err.message : 'Unknown error',
        color: 'red',
      });
    } finally {
      setLoading(false);
    }
  }, [gardenId]);

  useEffect(() => {
    void fetchVegetables();
  }, [fetchVegetables]);

  function openCreate() {
    setEditing(null);
    setName('');
    setQuantityImported(20);
    setSellingPrice(15000);
    setFormOpen(true);
  }

  function openEdit(veg: Vegetable) {
    setEditing(veg);
    setName(veg.name);
    setQuantityImported(veg.quantityImported);
    setSellingPrice(Number(veg.sellingPrice));
    setFormOpen(true);
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await apiRequest<Vegetable>(`/vegetables/${editing.id}`, {
          method: 'PUT',
          body: JSON.stringify({ name, quantityImported }),
        });
        notifications.show({
          title: 'Vegetable updated',
          message: `"${name}" updated`,
          color: 'forest',
        });
      } else {
        await apiRequest<Vegetable>('/vegetables', {
          method: 'POST',
          body: JSON.stringify({
            gardenId,
            name,
            quantityImported,
            sellingPrice,
          }),
        });
        notifications.show({
          title: 'Vegetable added',
          message: `"${name}" added with initial price history`,
          color: 'forest',
        });
      }
      setFormOpen(false);
      await fetchVegetables();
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

  async function handleDelete(veg: Vegetable) {
    if (!window.confirm(`Delete "${veg.name}"?`)) return;
    try {
      await apiRequest<void>(`/vegetables/${veg.id}`, { method: 'DELETE' });
      notifications.show({
        title: 'Vegetable deleted',
        message: `"${veg.name}" removed`,
        color: 'forest',
      });
      await fetchVegetables();
    } catch (err) {
      notifications.show({
        title: 'Delete failed',
        message: err instanceof Error ? err.message : 'Unknown error',
        color: 'red',
      });
    }
  }

  async function openPriceModal(veg: Vegetable) {
    setPriceModalVeg(veg);
    setNewPrice(Number(veg.sellingPrice));
    setLoadingHistory(true);
    try {
      const data = await apiRequest<VegetablePriceHistoryResponse>(
        `/vegetables/${veg.id}/price`,
      );
      setHistoryData(data);
    } catch (err) {
      notifications.show({
        title: 'Failed to load price history',
        message: err instanceof Error ? err.message : 'Unknown error',
        color: 'red',
      });
    } finally {
      setLoadingHistory(false);
    }
  }

  async function handleUpdatePrice(e: FormEvent) {
    e.preventDefault();
    if (!priceModalVeg) return;
    setSaving(true);
    try {
      await apiRequest(`/vegetables/${priceModalVeg.id}/price`, {
        method: 'PUT',
        body: JSON.stringify({ price: newPrice }),
      });
      notifications.show({
        title: 'Price updated',
        message: `New price ${formatCurrency(newPrice)} saved in history`,
        color: 'forest',
      });
      await fetchVegetables();
      await openPriceModal(priceModalVeg);
    } catch (err) {
      notifications.show({
        title: 'Price update failed',
        message: err instanceof Error ? err.message : 'Unknown error',
        color: 'red',
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Stack gap="md">
      <Group justify="space-between">
        <Title order={4} c="forest.8">
          Vegetables &amp; Price History
        </Title>
        <Button leftSection={<Plus size={16} />} onClick={openCreate}>
          Add Vegetable
        </Button>
      </Group>

      <Card className="garden-card" p="md">
        {loading ? (
          <Center py="lg">
            <Loader color="forest" />
          </Center>
        ) : vegetables.length === 0 ? (
          <Text size="sm" c="dimmed" ta="center" py="lg">
            No vegetables in this garden yet.
          </Text>
        ) : (
          <Table highlightOnHover>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Name</Table.Th>
                <Table.Th>Imported</Table.Th>
                <Table.Th>Sold</Table.Th>
                <Table.Th>In Stock</Table.Th>
                <Table.Th>Selling Price</Table.Th>
                <Table.Th ta="right">Actions</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {vegetables.map((veg) => {
                const available = veg.quantityImported - veg.quantitySold;
                return (
                  <Table.Tr key={veg.id}>
                    <Table.Td fw={600}>{veg.name}</Table.Td>
                    <Table.Td>{veg.quantityImported}</Table.Td>
                    <Table.Td>{veg.quantitySold}</Table.Td>
                    <Table.Td>
                      <Badge
                        color={available > 0 ? 'forest' : 'red'}
                        variant="light"
                      >
                        {available}
                      </Badge>
                    </Table.Td>
                    <Table.Td fw={600} c="forest.8">
                      {formatCurrency(veg.sellingPrice)}
                    </Table.Td>
                    <Table.Td>
                      <Group gap={6} justify="flex-end">
                        <Tooltip label="Update price & view history">
                          <ActionIcon
                            variant="light"
                            color="forest"
                            onClick={() => openPriceModal(veg)}
                          >
                            <DollarSign size={15} />
                          </ActionIcon>
                        </Tooltip>
                        <Tooltip label="Edit stock / name">
                          <ActionIcon
                            variant="subtle"
                            color="gray"
                            onClick={() => openEdit(veg)}
                          >
                            <Pencil size={15} />
                          </ActionIcon>
                        </Tooltip>
                        <Tooltip label="Delete vegetable">
                          <ActionIcon
                            variant="subtle"
                            color="red"
                            onClick={() => handleDelete(veg)}
                          >
                            <Trash2 size={15} />
                          </ActionIcon>
                        </Tooltip>
                      </Group>
                    </Table.Td>
                  </Table.Tr>
                );
              })}
            </Table.Tbody>
          </Table>
        )}
      </Card>

      <Modal
        opened={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? `Edit ${editing.name}` : 'Add Vegetable'}
        centered
      >
        <form onSubmit={handleSave}>
          <Stack gap="md">
            <TextInput
              label="Vegetable Name"
              placeholder="e.g. Organic Spinach"
              required
              value={name}
              onChange={(e) => setName(e.currentTarget.value)}
            />
            <NumberInput
              label="Quantity Imported"
              min={editing?.quantitySold ?? 0}
              allowDecimal={false}
              value={quantityImported}
              onChange={(val) => setQuantityImported(Number(val) || 0)}
            />
            {!editing && (
              <NumberInput
                label="Initial Selling Price (VND)"
                min={0}
                step={1000}
                value={sellingPrice}
                onChange={(val) => setSellingPrice(Number(val) || 0)}
              />
            )}
            <Group justify="flex-end">
              <Button variant="default" onClick={() => setFormOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" loading={saving}>
                {editing ? 'Save Changes' : 'Add'}
              </Button>
            </Group>
          </Stack>
        </form>
      </Modal>

      <Modal
        opened={Boolean(priceModalVeg)}
        onClose={() => setPriceModalVeg(null)}
        title={`Price & History — ${priceModalVeg?.name ?? ''}`}
        size="lg"
        centered
      >
        <Stack gap="md">
          <form onSubmit={handleUpdatePrice}>
            <Group align="flex-end">
              <NumberInput
                label="New Selling Price (VND)"
                min={0}
                step={1000}
                value={newPrice}
                onChange={(val) => setNewPrice(Number(val) || 0)}
                style={{ flex: 1 }}
              />
              <Button type="submit" loading={saving}>
                Update Price
              </Button>
            </Group>
          </form>

          <Group gap="xs" mt="xs">
            <History size={16} color="#245C45" />
            <Text fw={600} size="sm">
              Price History
            </Text>
          </Group>

          {loadingHistory ? (
            <Center py="md">
              <Loader size="sm" color="forest" />
            </Center>
          ) : (
            <Table>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>Price</Table.Th>
                  <Table.Th>Effective From</Table.Th>
                  <Table.Th>Effective To</Table.Th>
                  <Table.Th>Status</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {(historyData?.history ?? []).map((h) => (
                  <Table.Tr key={h.id}>
                    <Table.Td fw={600}>{formatCurrency(h.price)}</Table.Td>
                    <Table.Td>
                      {new Date(h.effectiveFrom).toLocaleString()}
                    </Table.Td>
                    <Table.Td>
                      {h.effectiveTo
                        ? new Date(h.effectiveTo).toLocaleString()
                        : '—'}
                    </Table.Td>
                    <Table.Td>
                      <Badge
                        size="sm"
                        color={h.effectiveTo ? 'gray' : 'forest'}
                        variant="light"
                      >
                        {h.effectiveTo ? 'Archived' : 'Active'}
                      </Badge>
                    </Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          )}
        </Stack>
      </Modal>
    </Stack>
  );
}

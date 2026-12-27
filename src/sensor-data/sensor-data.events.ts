export const SENSOR_DATA_RECORDED_EVENT = 'sensor.data.recorded';

export interface SensorDataRecordedEvent {
    id: string;
    gardenId: string;
    ownerId: string;
    deviceId: string;
    deviceIdentifier: string;
    temperature: string;
    humidity: string;
    recordedAt: string;
}
